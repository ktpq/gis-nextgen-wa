namespace ParcelDelivery.Api.Contracts;

public sealed class CreateParcelRequest
{
    public required string RecipientName { get; init; }
    public required string RecipientPhone { get; init; }
    public required string ParcelType { get; init; }
    public string? DeliveryAddress { get; init; }
    public double Latitude { get; init; }
    public double Longitude { get; init; }
}
