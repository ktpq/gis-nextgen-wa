USE ParcelDeliveryDb;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.ParcelHubs WHERE HubCode = N'HUB-BKK-01')
    INSERT INTO dbo.ParcelHubs (HubCode, Name, LocationName, Phone, Location)
    VALUES (N'HUB-BKK-01', N'ศูนย์คัดแยกพัสดุ บางนา-สุวรรณภูมิ', N'ถนนบางนา-ตราด กม.6', N'02-740-1001', geography::Point(13.6682, 100.6341, 4326));

IF NOT EXISTS (SELECT 1 FROM dbo.ParcelHubs WHERE HubCode = N'HUB-BKK-02')
    INSERT INTO dbo.ParcelHubs (HubCode, Name, LocationName, Phone, Location)
    VALUES (N'HUB-BKK-02', N'ศูนย์คัดแยกพัสดุ รังสิต-ดอนเมือง', N'ถนนพหลโยธิน รังสิต', N'02-530-2002', geography::Point(14.0185, 100.6140, 4326));

IF NOT EXISTS (SELECT 1 FROM dbo.ParcelHubs WHERE HubCode = N'HUB-BKK-03')
    INSERT INTO dbo.ParcelHubs (HubCode, Name, LocationName, Phone, Location)
    VALUES (N'HUB-BKK-03', N'ศูนย์คัดแยกพัสดุ พระราม 2', N'ถนนพระราม 2 ขาออก', N'02-450-3003', geography::Point(13.6345, 100.4123, 4326));

IF NOT EXISTS (SELECT 1 FROM dbo.ParcelHubs WHERE HubCode = N'HUB-BKK-04')
    INSERT INTO dbo.ParcelHubs (HubCode, Name, LocationName, Phone, Location)
    VALUES (N'HUB-BKK-04', N'ศูนย์คัดแยกพัสดุ บางซื่อ-จตุจักร', N'ถนนเตชะวณิช บางซื่อ', N'02-585-4004', geography::Point(13.8052, 100.5386, 4326));
GO
