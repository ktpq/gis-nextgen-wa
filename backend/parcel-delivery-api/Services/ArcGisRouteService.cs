using System.Globalization;
using System.Text.Json;
using NetTopologySuite.Geometries;

namespace ParcelDelivery.Api.Services;

public sealed class ArcGisRouteService(HttpClient httpClient, IConfiguration configuration)
{
    private const string RouteUrl = "https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World/solve";

    public async Task<RoadRoute> GetDrivingRouteAsync(Point origin, Point destination, CancellationToken cancellationToken)
    {
        var apiKey = configuration["ArcGIS:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new InvalidOperationException("ArcGIS API key is not configured on the server.");
        }

        var stops = string.Create(
            CultureInfo.InvariantCulture,
            $"{origin.X},{origin.Y};{destination.X},{destination.Y}");

        using var content = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["f"] = "json",
            ["token"] = apiKey,
            ["stops"] = stops,
            ["returnRoutes"] = "true",
            ["returnDirections"] = "false",
            ["outSR"] = "4326",
        });

        using var request = new HttpRequestMessage(HttpMethod.Post, RouteUrl)
        {
            Content = content,
        };
        request.Headers.Referrer = new Uri("http://localhost:4200/");

        using var response = await httpClient.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();

        using var json = JsonDocument.Parse(await response.Content.ReadAsStreamAsync(cancellationToken));
        var root = json.RootElement;
        if (root.TryGetProperty("error", out var error))
        {
            throw new InvalidOperationException(error.GetProperty("message").GetString() ?? "ArcGIS routing failed.");
        }

        var feature = root.GetProperty("routes").GetProperty("features")[0];
        var kilometers = feature.GetProperty("attributes").GetProperty("Total_Kilometers").GetDouble();
        var coordinates = feature.GetProperty("geometry").GetProperty("paths")[0]
            .EnumerateArray()
            .Select(point => new Coordinate(point[0].GetDouble(), point[1].GetDouble()))
            .ToArray();

        return new RoadRoute(new LineString(coordinates) { SRID = 4326 }, kilometers);
    }
}

public sealed record RoadRoute(LineString Geometry, double DistanceKm);
