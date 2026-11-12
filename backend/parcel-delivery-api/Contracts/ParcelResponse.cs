namespace ParcelDelivery.Api.Contracts;

public sealed record ParcelResponse(
    long ParcelId,
    string TrackingNumber,
    string RecipientName,
    string RecipientPhone,
    string ParcelType,
    string AssignedHubName,
    int AssignedHubId,
    double HubLatitude,
    double HubLongitude,
    double DistanceKm,
    double DistanceMeters,
    double EstimatedShippingFee,
    string Status,
    DateTimeOffset CreatedAt,
    IReadOnlyList<double[]> RouteCoordinates
);
