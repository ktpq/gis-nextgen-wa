namespace ParcelDelivery.Api.Contracts;

public sealed record HubResponse(
    int HubId,
    string HubCode,
    string Name,
    string LocationName,
    string Phone,
    double Latitude,
    double Longitude
);
