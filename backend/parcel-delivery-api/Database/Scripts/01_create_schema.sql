USE master;
GO

IF DB_ID(N'ParcelDeliveryDb') IS NULL
BEGIN
    CREATE DATABASE ParcelDeliveryDb;
END;
GO

USE ParcelDeliveryDb;
GO

IF OBJECT_ID(N'dbo.ParcelHubs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ParcelHubs (
        Id INT IDENTITY(1, 1) NOT NULL PRIMARY KEY,
        HubCode NVARCHAR(30) NOT NULL UNIQUE,
        Name NVARCHAR(200) NOT NULL,
        LocationName NVARCHAR(300) NOT NULL,
        Phone NVARCHAR(30) NOT NULL,
        Location GEOGRAPHY NOT NULL
    );
END;
GO

IF OBJECT_ID(N'dbo.ParcelOrders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ParcelOrders (
        Id BIGINT IDENTITY(1, 1) NOT NULL PRIMARY KEY,
        TrackingNumber NVARCHAR(30) NOT NULL UNIQUE,
        RecipientName NVARCHAR(150) NOT NULL,
        RecipientPhone NVARCHAR(30) NOT NULL,
        ParcelType NVARCHAR(30) NOT NULL,
        DeliveryAddress NVARCHAR(500) NULL,
        Destination GEOGRAPHY NOT NULL,
        RouteGeometry GEOGRAPHY NOT NULL,
        AssignedHubId INT NOT NULL,
        RouteDistanceMeters DECIMAL(12, 2) NOT NULL,
        EstimatedShippingFee DECIMAL(10, 2) NOT NULL,
        Status NVARCHAR(50) NOT NULL,
        CreatedAt DATETIMEOFFSET NOT NULL CONSTRAINT DF_ParcelOrders_CreatedAt DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_ParcelOrders_ParcelHubs FOREIGN KEY (AssignedHubId) REFERENCES dbo.ParcelHubs(Id)
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ParcelHubs_Location' AND object_id = OBJECT_ID(N'dbo.ParcelHubs'))
BEGIN
    CREATE SPATIAL INDEX IX_ParcelHubs_Location ON dbo.ParcelHubs(Location);
END;
GO
