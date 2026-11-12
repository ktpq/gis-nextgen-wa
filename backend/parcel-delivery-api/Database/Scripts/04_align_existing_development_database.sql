USE ParcelDeliveryDb;
GO

ALTER TABLE dbo.ParcelOrders ALTER COLUMN RouteDistanceMeters DECIMAL(12, 2) NOT NULL;
ALTER TABLE dbo.ParcelOrders ALTER COLUMN EstimatedShippingFee DECIMAL(10, 2) NOT NULL;
GO
