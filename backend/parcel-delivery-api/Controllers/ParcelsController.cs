using System.Data;
using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using NetTopologySuite.Geometries;
using ParcelDelivery.Api.Contracts;
using ParcelDelivery.Api.Services;

namespace ParcelDelivery.Api.Controllers;

[ApiController]
[Route("api/parcels")]
public class ParcelsController : ControllerBase
{
    private readonly ArcGisRouteService _routeService;
    private readonly string _connectionString;

    public ParcelsController(ArcGisRouteService routeService, IConfiguration configuration)
    {
        _routeService = routeService;
        _connectionString = configuration.GetConnectionString("ParcelDeliveryDb")
            ?? throw new InvalidOperationException("ParcelDeliveryDb connection string is not configured.");
    }

    [HttpGet("hubs")]
    public async Task<ActionResult<IReadOnlyList<HubResponse>>> GetHubs(CancellationToken cancellationToken)
    {
        return Ok(await ReadHubsAsync("dbo.usp_GetParcelHubs", null, cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<ParcelResponse>> CreateParcel(CreateParcelRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.RecipientName) || string.IsNullOrWhiteSpace(request.RecipientPhone))
        {
            return ValidationProblem("Recipient name and phone are required.");
        }

        var recipientPhone = request.RecipientPhone;
        if (!IsValidThaiMobilePhone(recipientPhone))
        {
            return ValidationProblem("Recipient phone must be a 10-digit Thai mobile number.");
        }

        if (request.Latitude is < -90 or > 90 || request.Longitude is < -180 or > 180)
        {
            return ValidationProblem("Latitude or longitude is invalid.");
        }

        var hubCandidates = await ReadHubsAsync(
            "dbo.usp_GetNearestHubCandidates",
            command =>
            {
                command.Parameters.Add("@DestinationLatitude", SqlDbType.Float).Value = request.Latitude;
                command.Parameters.Add("@DestinationLongitude", SqlDbType.Float).Value = request.Longitude;
                command.Parameters.Add("@CandidateCount", SqlDbType.Int).Value = 4;
            },
            cancellationToken);
        if (hubCandidates.Count == 0) return Problem("No parcel hubs are configured.", statusCode: 500);

        var destination = new Point(request.Longitude, request.Latitude) { SRID = 4326 };
        var routeCandidates = await Task.WhenAll(hubCandidates.Select(async hub => new
        {
            Hub = hub,
            Route = await _routeService.GetDrivingRouteAsync(
                new Point(hub.Longitude, hub.Latitude) { SRID = 4326 },
                destination,
                cancellationToken),
        }));

        var selected = routeCandidates.MinBy(candidate => candidate.Route.DistanceKm)!;
        var distanceMeters = Math.Round(selected.Route.DistanceKm * 1000);
        var shippingFee = CalculateShippingFee(request.ParcelType, selected.Route.DistanceKm);
        var trackingNumber = CreateTrackingNumber();
        var parcelId = await CreateParcelOrderAsync(
            request, recipientPhone, selected.Hub.HubId, trackingNumber, selected.Route.Geometry,
            distanceMeters, shippingFee, cancellationToken);

        var response = new ParcelResponse(
            parcelId, trackingNumber, request.RecipientName.Trim(), recipientPhone, request.ParcelType,
            selected.Hub.Name, selected.Hub.HubId,
            selected.Hub.Latitude, selected.Hub.Longitude, Math.Round(selected.Route.DistanceKm, 2),
            distanceMeters, shippingFee, "Ready For Dispatch", DateTimeOffset.UtcNow,
            selected.Route.Geometry.Coordinates.Select(point => new[] { point.X, point.Y }).ToArray());

        return Created($"api/parcels/{parcelId}", response);
    }

    private async Task<List<HubResponse>> ReadHubsAsync(
        string procedureName,
        Action<SqlCommand>? configure,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand(procedureName, connection)
        {
            CommandType = CommandType.StoredProcedure,
        };
        configure?.Invoke(command);

        await connection.OpenAsync(cancellationToken);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var hubs = new List<HubResponse>();

        while (await reader.ReadAsync(cancellationToken))
        {
            hubs.Add(new HubResponse(
                reader.GetInt32(reader.GetOrdinal("HubId")),
                reader.GetString(reader.GetOrdinal("HubCode")),
                reader.GetString(reader.GetOrdinal("Name")),
                reader.GetString(reader.GetOrdinal("LocationName")),
                reader.GetString(reader.GetOrdinal("Phone")),
                reader.GetDouble(reader.GetOrdinal("Latitude")),
                reader.GetDouble(reader.GetOrdinal("Longitude"))));
        }

        return hubs;
    }

    private async Task<long> CreateParcelOrderAsync(
        CreateParcelRequest request,
        string recipientPhone,
        int hubId,
        string trackingNumber,
        LineString routeGeometry,
        double distanceMeters,
        double shippingFee,
        CancellationToken cancellationToken)
    {
        await using var connection = new SqlConnection(_connectionString);
        await using var command = new SqlCommand("dbo.usp_CreateParcelOrder", connection)
        {
            CommandType = CommandType.StoredProcedure,
        };

        command.Parameters.Add("@TrackingNumber", SqlDbType.NVarChar, 30).Value = trackingNumber;
        command.Parameters.Add("@RecipientName", SqlDbType.NVarChar, 150).Value = request.RecipientName.Trim();
        command.Parameters.Add("@RecipientPhone", SqlDbType.NVarChar, 30).Value = recipientPhone;
        command.Parameters.Add("@ParcelType", SqlDbType.NVarChar, 30).Value = request.ParcelType;
        command.Parameters.Add("@DeliveryAddress", SqlDbType.NVarChar, 500).Value =
            string.IsNullOrWhiteSpace(request.DeliveryAddress) ? DBNull.Value : request.DeliveryAddress.Trim();
        command.Parameters.Add("@DestinationLatitude", SqlDbType.Float).Value = request.Latitude;
        command.Parameters.Add("@DestinationLongitude", SqlDbType.Float).Value = request.Longitude;
        command.Parameters.Add("@RouteWkt", SqlDbType.NVarChar, -1).Value = routeGeometry.AsText();
        command.Parameters.Add("@AssignedHubId", SqlDbType.Int).Value = hubId;
        command.Parameters.Add("@RouteDistanceMeters", SqlDbType.Decimal).Value = Convert.ToDecimal(distanceMeters);
        command.Parameters.Add("@EstimatedShippingFee", SqlDbType.Decimal).Value = Convert.ToDecimal(shippingFee);

        await connection.OpenAsync(cancellationToken);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
        {
            throw new InvalidOperationException("The parcel order was not created.");
        }

        return Convert.ToInt64(reader.GetValue(reader.GetOrdinal("ParcelId")));
    }

    private static double CalculateShippingFee(string parcelType, double distanceKm)
    {
        var baseFee = parcelType switch
        {
            "BOX_MEDIUM" => 50,
            "BOX_LARGE" => 80,
            "FRAGILE" => 65,
            _ => 35,
        };

        return Math.Round(baseFee + distanceKm * 3);
    }

    private static string CreateTrackingNumber() =>
        $"TH-{DateTime.UtcNow.ToString("yyyyMM", CultureInfo.InvariantCulture)}-{Random.Shared.Next(100000, 1000000)}";

    private static bool IsValidThaiMobilePhone(string phone) =>
        phone.Length == 10 && phone[0] == '0' && phone.All(char.IsDigit);
}
