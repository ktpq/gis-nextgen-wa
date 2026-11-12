USE ParcelDeliveryDb;
GO

CREATE OR ALTER PROCEDURE dbo.usp_GetParcelHubs
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        Id AS HubId, HubCode, Name, LocationName, Phone,
        Location.Lat AS Latitude, Location.Long AS Longitude
    FROM dbo.ParcelHubs
    ORDER BY Id;
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_GetNearestHubCandidates
    @DestinationLatitude FLOAT,
    @DestinationLongitude FLOAT,
    @CandidateCount INT = 4
AS
BEGIN
    SET NOCOUNT ON;

    IF @DestinationLatitude NOT BETWEEN -90 AND 90
       OR @DestinationLongitude NOT BETWEEN -180 AND 180
    BEGIN
        RAISERROR('Invalid destination coordinates.', 16, 1);
        RETURN;
    END;

    DECLARE @Destination GEOGRAPHY = geography::Point(@DestinationLatitude, @DestinationLongitude, 4326);

    SELECT TOP (@CandidateCount)
        Id AS HubId, HubCode, Name, LocationName, Phone,
        Location.Lat AS Latitude, Location.Long AS Longitude,
        CAST(Location.STDistance(@Destination) AS DECIMAL(12, 2)) AS StraightLineDistanceMeters
    FROM dbo.ParcelHubs
    ORDER BY Location.STDistance(@Destination);
END;
GO

CREATE OR ALTER PROCEDURE dbo.usp_CreateParcelOrder
    @TrackingNumber NVARCHAR(30),
    @RecipientName NVARCHAR(150),
    @RecipientPhone NVARCHAR(30),
    @ParcelType NVARCHAR(30),
    @DeliveryAddress NVARCHAR(500) = NULL,
    @DestinationLatitude FLOAT,
    @DestinationLongitude FLOAT,
    @RouteWkt NVARCHAR(MAX),
    @AssignedHubId INT,
    @RouteDistanceMeters DECIMAL(12, 2),
    @EstimatedShippingFee DECIMAL(10, 2)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @DestinationLatitude NOT BETWEEN -90 AND 90
       OR @DestinationLongitude NOT BETWEEN -180 AND 180
    BEGIN
        RAISERROR('Invalid destination coordinates.', 16, 1);
        RETURN;
    END;

    IF NOT EXISTS (SELECT 1 FROM dbo.ParcelHubs WHERE Id = @AssignedHubId)
    BEGIN
        RAISERROR('Assigned hub does not exist.', 16, 1);
        RETURN;
    END;

    DECLARE @Destination GEOGRAPHY = geography::Point(@DestinationLatitude, @DestinationLongitude, 4326);
    DECLARE @RouteGeometry GEOGRAPHY = geography::STGeomFromText(@RouteWkt, 4326);

    INSERT INTO dbo.ParcelOrders (
        TrackingNumber, RecipientName, RecipientPhone, ParcelType, DeliveryAddress,
        Destination, RouteGeometry, AssignedHubId, RouteDistanceMeters,
        EstimatedShippingFee, Status
    )
    VALUES (
        @TrackingNumber, @RecipientName, @RecipientPhone, @ParcelType, @DeliveryAddress,
        @Destination, @RouteGeometry, @AssignedHubId, @RouteDistanceMeters,
        @EstimatedShippingFee, N'Ready For Dispatch'
    );

    SELECT SCOPE_IDENTITY() AS ParcelId, @TrackingNumber AS TrackingNumber;
END;
GO
