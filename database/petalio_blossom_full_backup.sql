-- MySQL dump 10.13  Distrib 9.7.4, for Win64 (x86_64)
--
-- Host: localhost    Database: petalio_blossom
-- ------------------------------------------------------
-- Server version	9.7.4

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `petalio_blossom`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `petalio_blossom` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `petalio_blossom`;

--
-- Table structure for table `business_officers`
--

DROP TABLE IF EXISTS `business_officers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `business_officers` (
  `officer_id` int NOT NULL,
  `name` varchar(100) NOT NULL,
  `contact_number` varchar(20) DEFAULT NULL,
  `assigned_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`officer_id`),
  CONSTRAINT `business_officers_ibfk_1` FOREIGN KEY (`officer_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `business_officers`
--

LOCK TABLES `business_officers` WRITE;
/*!40000 ALTER TABLE `business_officers` DISABLE KEYS */;
INSERT INTO `business_officers` VALUES (2,'Anuki Perera','+94 77 123 4567','2026-12-03 06:02:06');
/*!40000 ALTER TABLE `business_officers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `customer_id` int NOT NULL,
  `customer_name` varchar(120) DEFAULT NULL,
  `contact_number` varchar(20) DEFAULT NULL,
  `address` varchar(255) NOT NULL,
  `city` varchar(50) DEFAULT 'Colombo',
  `redeemed_points` int DEFAULT '0',
  `bonus_wallet` decimal(10,2) DEFAULT '0.00',
  `registered_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`customer_id`),
  CONSTRAINT `customers_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (5,'The Kingsbury Hotel Colombo','+94 77 333 4455','48 Janadhipathi Mawatha','Colombo 01',0,0.00,'2026-12-03 06:02:06'),(6,'Shangri-La Banquets','+94 76 555 6677','1 Galle Face','Colombo 02',0,0.00,'2026-12-03 06:02:06'),(7,'Sahas Hasaranga','0774228936','','',0,0.00,'2026-12-03 09:00:13'),(8,'Sahas Hasaranga','0774228936','','',500,500.00,'2026-12-11 05:13:30'),(12,'pawani buddhini','0774228936','','',0,0.00,'2026-12-13 09:26:24');
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `deliveries`
--

DROP TABLE IF EXISTS `deliveries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `deliveries` (
  `delivery_id` int NOT NULL AUTO_INCREMENT,
  `delivery_code` varchar(30) DEFAULT NULL,
  `order_id` int NOT NULL,
  `business_officer_id` int DEFAULT '2',
  `vehicle_number` varchar(50) DEFAULT NULL,
  `driver_name` varchar(100) DEFAULT NULL,
  `driver_phone` varchar(20) DEFAULT NULL,
  `destination_address` varchar(255) DEFAULT NULL,
  `delivery_date` date DEFAULT NULL,
  `status` enum('SCHEDULED','IN_TRANSIT','DELIVERED','FAILED') DEFAULT 'SCHEDULED',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`delivery_id`),
  UNIQUE KEY `order_id` (`order_id`),
  UNIQUE KEY `delivery_code` (`delivery_code`),
  KEY `business_officer_id` (`business_officer_id`),
  CONSTRAINT `deliveries_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`),
  CONSTRAINT `deliveries_ibfk_2` FOREIGN KEY (`business_officer_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `deliveries`
--

LOCK TABLES `deliveries` WRITE;
/*!40000 ALTER TABLE `deliveries` DISABLE KEYS */;
INSERT INTO `deliveries` VALUES (1,'DEL-101',1,2,NULL,NULL,NULL,NULL,'2026-12-03','DELIVERED','2026-12-03 06:02:06'),(2,'DEL-102',3,2,NULL,NULL,NULL,NULL,'2026-12-03','DELIVERED','2026-12-03 06:02:06'),(3,'DEL-103',4,2,NULL,NULL,NULL,NULL,'2026-12-03','DELIVERED','2026-12-03 06:02:06'),(4,'DEL-5-687',5,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Gally','2026-12-12','SCHEDULED','2026-12-11 07:32:24'),(5,'DEL-6-213',6,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Thjko','2026-12-12','DELIVERED','2026-12-11 07:39:00'),(6,'DEL-7-965',7,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Gjnvc','2026-12-12','SCHEDULED','2026-12-11 07:59:25'),(7,'DEL-8-344',8,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Ftgvgg','2026-12-12','DELIVERED','2026-12-11 08:30:26'),(8,'DEL-9-901',9,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Ftgvgg','2026-12-12','DELIVERED','2026-12-11 08:30:26'),(9,'DEL-10-165',10,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Ftgvgg','2026-12-12','DELIVERED','2026-12-11 08:30:26'),(10,'DEL-11-263',11,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-12','DELIVERED','2026-12-11 13:54:37'),(11,'DEL-12-476',12,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-12','DELIVERED','2026-12-11 13:56:22'),(12,'DEL-13-738',13,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-12','IN_TRANSIT','2026-12-11 13:58:13'),(13,'DEL-14-620',14,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Gallr','2026-12-12','DELIVERED','2026-12-11 14:01:24'),(14,'DEL-15-905',15,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Gallr','2026-12-12','DELIVERED','2026-12-11 14:01:24'),(15,'DEL-16-604',16,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-13','DELIVERED','2026-12-11 18:36:30'),(16,'DEL-17-673',17,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-13','DELIVERED','2026-12-11 18:36:30'),(17,'DEL-18-371',18,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-13','DELIVERED','2026-12-11 18:46:05'),(18,'DEL-19-325',19,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-13','DELIVERED','2026-12-12 05:24:30'),(19,'DEL-20-371',20,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-13','DELIVERED','2026-12-12 05:44:58'),(20,'DEL-21-636',21,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-13','DELIVERED','2026-12-12 06:07:15'),(21,'DEL-22-465',22,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-13','DELIVERED','2026-12-12 06:36:15'),(22,'DEL-23-477',23,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galleg','2026-12-13','DELIVERED','2026-12-12 06:51:05'),(23,'DEL-24-771',24,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-14','DELIVERED','2026-12-13 05:14:19'),(24,'DEL-25-956',25,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-14','SCHEDULED','2026-12-13 07:27:02'),(25,'DEL-26-580',26,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-14','SCHEDULED','2026-12-13 07:29:46'),(26,'DEL-27-271',27,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-14','SCHEDULED','2026-12-13 07:32:55'),(27,'DEL-28-253',28,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-14','DELIVERED','2026-12-13 08:05:07'),(28,'DEL-29-106',29,2,'WP CAD-4521','Sunil Shantha','+94 77 123 4567','Galle','2026-12-14','DELIVERED','2026-12-13 09:27:12');
/*!40000 ALTER TABLE `deliveries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `demand_forecasts`
--

DROP TABLE IF EXISTS `demand_forecasts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `demand_forecasts` (
  `forecast_id` int NOT NULL AUTO_INCREMENT,
  `flower_id` int NOT NULL,
  `season_event` varchar(50) DEFAULT 'Normal',
  `predicted_demand` int NOT NULL,
  `unit_price` decimal(10,2) DEFAULT '300.00',
  `forecast_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`forecast_id`),
  KEY `flower_id` (`flower_id`),
  CONSTRAINT `demand_forecasts_ibfk_1` FOREIGN KEY (`flower_id`) REFERENCES `flowers` (`flower_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `demand_forecasts`
--

LOCK TABLES `demand_forecasts` WRITE;
/*!40000 ALTER TABLE `demand_forecasts` DISABLE KEYS */;
INSERT INTO `demand_forecasts` VALUES (1,1,'Wedding Season',525,350.00,'2026-12-03','2026-12-03 06:02:06'),(2,3,'Wedding Season',280,830.00,'2026-12-03','2026-12-03 06:02:06'),(3,9,'Valentine\'s Day',650,1500.00,'2026-12-03','2026-12-03 06:02:06'),(5,2,'Wedding Season',1105,420.00,'2026-12-11','2026-12-11 08:50:40');
/*!40000 ALTER TABLE `demand_forecasts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `expenses`
--

DROP TABLE IF EXISTS `expenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `expenses` (
  `expense_id` int NOT NULL AUTO_INCREMENT,
  `officer_id` int NOT NULL,
  `description` varchar(255) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `expense_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`expense_id`),
  KEY `officer_id` (`officer_id`),
  CONSTRAINT `expenses_ibfk_1` FOREIGN KEY (`officer_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `expenses`
--

LOCK TABLES `expenses` WRITE;
/*!40000 ALTER TABLE `expenses` DISABLE KEYS */;
INSERT INTO `expenses` VALUES (1,2,'Delivery van fuel for Nuwara Eliya - Colombo trip',18500.00,'2026-12-03 06:02:06'),(2,2,'Packaging corrugated boxes & hydration sheets',32000.00,'2026-12-03 06:02:06');
/*!40000 ALTER TABLE `expenses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `flowers`
--

DROP TABLE IF EXISTS `flowers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `flowers` (
  `flower_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `category` varchar(50) NOT NULL,
  `color` varchar(30) DEFAULT 'White',
  `unit_price` decimal(10,2) NOT NULL,
  `image_url` text,
  `description` text,
  `supplier_id` int DEFAULT NULL,
  `stock_quantity` int DEFAULT '100',
  `stock` int DEFAULT '100',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `approval_status` varchar(20) NOT NULL DEFAULT 'APPROVED',
  `rejection_reason` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`flower_id`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `flowers`
--

LOCK TABLES `flowers` WRITE;
/*!40000 ALTER TABLE `flowers` DISABLE KEYS */;
INSERT INTO `flowers` VALUES (1,'Rose','Rose','Red',350.00,'/images/uploads/flower_1797152593837_c0a9dd3b.jpg','Grade A long-stem luxury roses cultivated in Nuwara Eliya misty hills.',3,0,0,'2026-12-03 06:02:06','APPROVED',NULL),(2,'Orchid','Orchid','White',420.00,'http://localhost:5001/images/orchid.jpg','Upscale tropical highland shaded orchid sprays for corporate & wedding styling.',3,123,123,'2026-12-03 06:02:06','APPROVED',NULL),(3,'Lily','Lily','White',830.00,'http://localhost:5001/images/lily.jpg','Fragrant Oriental white lilies with stately stems grown in Ambewela alpine fields.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(4,'Carnation','Carnation','Red',300.00,'http://localhost:5001/images/carnation.jpg','Long-lasting ruffled cut carnations from Hakgala terraced estates.',3,36091,36091,'2026-12-03 06:02:06','APPROVED',NULL),(5,'Chrysanthemum','Chrysanthemum','White',240.00,'http://localhost:5001/images/chrysanthemum.jpg','Traditional festival bloom harvested across Welimada plateau.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(6,'Gerbera','Gerbera','Yellow',200.00,'http://localhost:5001/images/gerbera.jpg','Large daisy-like blooms from Bandarawela, bright commercial bouquet filler.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(7,'Lisianthus','Lisianthus','White',510.00,'http://localhost:5001/images/lisianthus.jpg','Double-petaled eustoma grandiflorum with extended 14-day vase life.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(8,'Lavender','Lavender','Purple',975.00,'http://localhost:5001/images/lavender.jpg','Aromatic English lavender with papery violet florets, dried & fresh styling.',3,600,600,'2026-12-03 06:02:06','APPROVED',NULL),(9,'Baby\'s Breath','Baby\'s Breath','White',1500.00,'http://localhost:5001/images/baby_breath.jpg','Airy cloud gypsophila bunches, essential bridal bouquet foundation.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(10,'Sunflower','Sunflower','Yellow',270.00,'http://localhost:5001/images/sunflower.jpg','Golden yellow cut sunflowers harvested from Pedro Highlands.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(11,'Tulip','Tulip','Red',710.00,'http://localhost:5001/images/tulip.jpg','Imported Grade-A elegant Dutch tulips for luxury VIP banquets.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(12,'Hydrangea','Hydrangea','White',1000.00,'http://localhost:5001/images/hydrangea.jpg','Massive lush round floral heads grown in Hakgala temperate climate.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(13,'Peony','Peony','Pink',1760.00,'http://localhost:5001/images/peony.jpg','Opulent luxury blooms in soft blush, premier flower for bridal arches.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(14,'Freesia','Freesia','White',420.00,'http://localhost:5001/images/freesia.jpg','Sweetly scented funnel-shaped flowers popular in bridal perfumed decor.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(15,'Bird of Paradise','Bird of Paradise','Orange',800.00,'http://localhost:5001/images/bird_paradise.jpg','Stately exotic crane flower with vivid plumage, architectural focal bloom.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(16,'Ranunculus','Ranunculus','Orange',995.00,'http://localhost:5001/images/ranunculus.jpg','Layered papery petals resembling mini roses, favorite among Colombo florists.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(17,'Tuberose','Tuberose','White',265.00,'http://localhost:5001/images/tuberose.jpg','Intensely fragrant white floral spikes used extensively for garlands & banquets.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(18,'Eucalyptus','Eucalyptus','Green',250.00,'http://localhost:5001/images/eucalyptus.jpg','Aromatic silver-green rounded foliage, indispensable filler greenery.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(19,'Alstroemeria','Alstroemeria','Pink',280.00,'http://localhost:5001/images/alstroemeria.jpg','Lily of the Incas with multiple miniature blooms per stem, long vase life.',3,100,100,'2026-12-03 06:02:06','APPROVED',NULL),(21,'Jasmine','Traditional','White',180.00,'http://localhost:5001/images/jasmine.jpg','Freshly hand-picked sweet fragrant white jasmine blooms for temple offerings & decor.',3,99,99,'2026-12-03 06:02:13','APPROVED',NULL),(24,'Dahlia','Seasonal','Multi',258.00,'/images/uploads/flower_1797148388451_4773d46d.jpg','Supplier-proposed Dahlia blooms awaiting Officer approval',3,250,250,'2026-12-13 07:53:08','APPROVED',NULL),(25,'Chami','Seasonal','Multi',250.00,'/images/uploads/flower_1797152491601_a37a5f34.jpg','Supplier-proposed Chami blooms awaiting Officer approval',3,250,250,'2026-12-13 09:01:31','APPROVED',NULL);
/*!40000 ALTER TABLE `flowers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory`
--

DROP TABLE IF EXISTS `inventory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory` (
  `inventory_id` int NOT NULL AUTO_INCREMENT,
  `flower_id` int NOT NULL,
  `stock_quantity` int NOT NULL DEFAULT '0',
  `reorder_level` int NOT NULL DEFAULT '50',
  `last_restocked` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`inventory_id`),
  UNIQUE KEY `flower_id` (`flower_id`),
  CONSTRAINT `inventory_ibfk_1` FOREIGN KEY (`flower_id`) REFERENCES `flowers` (`flower_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory`
--

LOCK TABLES `inventory` WRITE;
/*!40000 ALTER TABLE `inventory` DISABLE KEYS */;
INSERT INTO `inventory` VALUES (1,1,0,50,'2026-12-13 09:27:12'),(2,2,123,40,'2026-12-13 09:03:18'),(3,3,100,40,'2026-12-13 09:03:18'),(4,4,36091,60,'2026-12-13 09:03:18'),(5,5,100,50,'2026-12-13 09:03:18'),(6,6,100,50,'2026-12-13 09:03:18'),(7,7,100,50,'2026-12-13 09:03:18'),(8,8,600,50,'2026-12-13 09:03:18'),(9,9,100,70,'2026-12-13 09:03:18'),(10,10,100,30,'2026-12-13 09:03:18'),(11,11,100,35,'2026-12-13 09:03:18'),(12,12,100,25,'2026-12-13 09:03:18'),(13,13,100,20,'2026-12-13 09:03:18'),(14,14,100,35,'2026-12-13 09:03:18'),(15,15,100,30,'2026-12-13 09:03:18'),(16,16,100,25,'2026-12-13 09:03:18'),(17,17,100,45,'2026-12-13 09:03:18'),(18,18,100,50,'2026-12-13 09:03:18'),(19,19,100,45,'2026-12-13 09:03:18'),(21,21,99,30,'2026-12-13 09:03:18'),(24,24,250,30,'2026-12-13 09:03:18'),(25,25,250,30,'2026-12-13 09:03:18');
/*!40000 ALTER TABLE `inventory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `invoice_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `tax_amount` decimal(10,2) DEFAULT '0.00',
  `date` date DEFAULT NULL,
  `status` enum('UNPAID','PAID','CANCELLED') DEFAULT 'UNPAID',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `customer_name` varchar(120) DEFAULT NULL,
  `invoice_number` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`invoice_id`),
  UNIQUE KEY `order_id` (`order_id`),
  CONSTRAINT `invoices_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoices`
--

LOCK TABLES `invoices` WRITE;
/*!40000 ALTER TABLE `invoices` DISABLE KEYS */;
INSERT INTO `invoices` VALUES (1,1,14400.00,0.00,'2026-12-03','PAID','2026-12-03 06:02:06',NULL,NULL),(2,2,34135.00,0.00,'2026-12-03','UNPAID','2026-12-03 06:02:06',NULL,NULL),(3,3,52145.00,0.00,'2026-12-03','PAID','2026-12-03 06:02:06',NULL,NULL),(4,4,22050.00,0.00,'2026-12-03','PAID','2026-12-03 06:02:06',NULL,NULL),(5,5,1880.00,0.00,NULL,'PAID','2026-12-11 07:32:24','Sahas Hasaranga','INV-5-4058'),(6,6,2200.00,0.00,NULL,'PAID','2026-12-11 07:39:00','Sahas Hasaranga','INV-6-0500'),(7,7,3300.00,0.00,NULL,'PAID','2026-12-11 07:59:25','Sahas Hasaranga','INV-7-5218'),(8,8,1250.00,0.00,NULL,'PAID','2026-12-11 08:30:26','Sahas Hasaranga','INV-8-6747'),(9,9,800.00,0.00,NULL,'PAID','2026-12-11 08:30:26','Sahas Hasaranga','INV-9-6754'),(10,10,600.00,0.00,NULL,'PAID','2026-12-11 08:30:26','Sahas Hasaranga','INV-10-6760'),(11,11,550.00,0.00,NULL,'PAID','2026-12-11 13:54:37','Sahas Hasaranga','INV-11-7357'),(12,12,600.00,0.00,NULL,'PAID','2026-12-11 13:56:22','Sahas Hasaranga','INV-12-2693'),(13,13,1100.00,0.00,NULL,'PAID','2026-12-11 13:58:13','Sahas Hasaranga','INV-13-3635'),(14,14,550.00,0.00,NULL,'PAID','2026-12-11 14:01:24','Sahas Hasaranga','INV-14-4371'),(15,15,400.00,0.00,NULL,'PAID','2026-12-11 14:01:24','Sahas Hasaranga','INV-15-4376'),(16,16,550.00,0.00,NULL,'PAID','2026-12-11 18:36:30','Sahas Hasaranga','INV-16-0083'),(17,17,400.00,0.00,NULL,'PAID','2026-12-11 18:36:30','Sahas Hasaranga','INV-17-0094'),(18,18,380.00,0.00,NULL,'PAID','2026-12-11 18:46:05','Sahas Hasaranga','INV-18-5410'),(19,19,550.00,0.00,NULL,'PAID','2026-12-12 05:24:30','Sahas Hasaranga','INV-19-0773'),(20,20,550.00,0.00,NULL,'PAID','2026-12-12 05:44:58','Sahas Hasaranga','INV-20-8298'),(21,21,550.00,0.00,NULL,'PAID','2026-12-12 06:07:15','Sahas Hasaranga','INV-21-5436'),(22,22,550.00,0.00,NULL,'PAID','2026-12-12 06:36:15','Sahas Hasaranga','INV-22-5200'),(23,23,600.00,0.00,NULL,'PAID','2026-12-12 06:51:05','Sahas Hasaranga','INV-23-5671'),(24,24,550.00,0.00,NULL,'PAID','2026-12-13 05:14:19','Sahas Hasaranga','INV-24-9288'),(25,25,4600.00,0.00,NULL,'PAID','2026-12-13 07:27:02','Sahas Hasaranga','INV-25-2758'),(26,26,620.00,0.00,NULL,'PAID','2026-12-13 07:29:46','Sahas Hasaranga','INV-26-6776'),(27,27,620.00,0.00,NULL,'PAID','2026-12-13 07:32:55','Sahas Hasaranga','INV-27-5518'),(28,28,30650.00,0.00,NULL,'PAID','2026-12-13 08:05:07','Sahas Hasaranga','INV-28-7783'),(29,29,70200.00,0.00,NULL,'PAID','2026-12-13 09:27:12','pawani buddhini','INV-29-2249');
/*!40000 ALTER TABLE `invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `id` int DEFAULT NULL,
  `order_id` int DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  `role` varchar(50) DEFAULT 'ALL',
  `title` varchar(255) DEFAULT '',
  `message` text NOT NULL,
  `type` varchar(50) DEFAULT 'SYSTEM',
  `is_read` tinyint(1) DEFAULT '0',
  `status` enum('UNREAD','READ') DEFAULT 'UNREAD',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `review_id` int DEFAULT NULL,
  `flower_id` int DEFAULT NULL,
  `order_code` varchar(40) DEFAULT NULL,
  PRIMARY KEY (`notification_id`),
  KEY `order_id` (`order_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`),
  CONSTRAINT `notifications_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=157 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,1,NULL,2,'ALL','Estate Alert','Gerbera stock is currently at 45 stems, below reorder level (50).','SYSTEM',0,'UNREAD','2026-12-03 06:02:06',NULL,NULL,NULL),(2,2,NULL,1,'ALL','Estate Alert','Gamini Disanayake (Welimada) registered as a new supplier.','SYSTEM',0,'UNREAD','2026-12-03 06:02:06',NULL,NULL,NULL),(3,3,3,2,'ALL','Estate Alert','The Kingsbury Hotel placed order ORD-1003 (Wedding Season).','SYSTEM',1,'READ','2026-12-03 06:02:06',NULL,NULL,NULL),(4,4,NULL,9,'SUPPLIER','Account Approved','Your supplier registration (tharushi) has been approved! You can now log in to Petalio Blossom.','APPROVAL',0,'UNREAD','2026-12-11 05:44:42',NULL,NULL,NULL),(5,5,NULL,4,'SUPPLIER','Account Approved','Your supplier registration (Welimada Mist Orchid Nurseries) has been approved! You can now log in to Petalio Blossom.','APPROVAL',0,'UNREAD','2026-12-11 05:48:06',NULL,NULL,NULL),(6,6,NULL,10,'SUPPLIER','Account Approved','Your supplier registration (Ella Mountain Carnations) has been approved! You can now log in to Petalio Blossom.','APPROVAL',0,'UNREAD','2026-12-11 05:48:20',NULL,NULL,NULL),(7,7,NULL,11,'SUPPLIER','Account Approved','Your supplier registration (Horton Plains Vallery Flora) has been approved! You can now log in to Petalio Blossom.','APPROVAL',1,'READ','2026-12-11 05:56:31',NULL,NULL,NULL),(10,10,5,7,'ALL','Order Cancelled','Your floral order PB-1293 is now Cancelled.','SYSTEM',0,'UNREAD','2026-12-11 07:38:20',NULL,NULL,NULL),(12,12,6,7,'ALL','Order Preparing','Your floral order PB-6381 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-11 07:43:34',NULL,NULL,NULL),(13,13,6,7,'ALL','Order Preparing','Your floral order PB-6381 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-11 07:43:44',NULL,NULL,NULL),(14,14,6,7,'ALL','Order Ready','Your floral order PB-6381 is now Ready.','SYSTEM',0,'UNREAD','2026-12-11 07:44:37',NULL,NULL,NULL),(15,15,6,7,'ALL','Order Dispatched','Your floral order PB-6381 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-11 07:46:36',NULL,NULL,NULL),(16,16,6,7,'ALL','Order Delivered','Your floral order PB-6381 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-11 07:47:17',NULL,NULL,NULL),(18,18,7,7,'ALL','Order Preparing','Your floral order PB-9362 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-11 08:18:09',NULL,NULL,NULL),(19,19,7,7,'ALL','Order Cancelled','Your floral order PB-9362 is now Cancelled.','SYSTEM',0,'UNREAD','2026-12-11 08:29:30',NULL,NULL,NULL),(21,21,8,7,'ALL','Order Preparing','Your floral order PB-9031-1 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-11 08:31:36',NULL,NULL,NULL),(22,22,8,7,'ALL','Order Preparing','Your floral order PB-9031-1 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-11 08:31:38',NULL,NULL,NULL),(25,25,2,6,'ALL','Order Cancelled','Your floral order ORD-1002 is now Cancelled.','SYSTEM',0,'UNREAD','2026-12-11 08:32:35',NULL,NULL,NULL),(26,26,8,7,'ALL','Order Ready','Your floral order PB-9031-1 is now Ready.','SYSTEM',0,'UNREAD','2026-12-11 08:32:46',NULL,NULL,NULL),(27,27,8,7,'ALL','Order Dispatched','Your floral order PB-9031-1 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-11 08:32:49',NULL,NULL,NULL),(28,28,8,7,'ALL','Order Delivered','Your floral order PB-9031-1 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-11 08:33:18',NULL,NULL,NULL),(29,29,10,7,'ALL','Order Preparing','Your floral order PB-9031-3 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-11 08:34:09',NULL,NULL,NULL),(30,30,10,7,'ALL','Order Ready','Your floral order PB-9031-3 is now Ready.','SYSTEM',0,'UNREAD','2026-12-11 08:34:14',NULL,NULL,NULL),(31,31,10,7,'ALL','Order Dispatched','Your floral order PB-9031-3 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-11 08:34:19',NULL,NULL,NULL),(32,32,10,7,'ALL','Order Delivered','Your floral order PB-9031-3 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-11 08:34:20',NULL,NULL,NULL),(33,33,9,7,'ALL','Order Preparing','Your floral order PB-9031-2 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-11 08:34:40',NULL,NULL,NULL),(34,34,9,7,'ALL','Order Dispatched','Your floral order PB-9031-2 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-11 08:34:44',NULL,NULL,NULL),(35,35,9,7,'ALL','Order Delivered','Your floral order PB-9031-2 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-11 08:34:45',NULL,NULL,NULL),(36,36,8,3,'SUPPLIER','Payout Received','Business Officer settled Rs. 893 via Cash for Order #PB-9031-1.','PAYOUT',1,'READ','2026-12-11 08:34:58',NULL,NULL,NULL),(37,37,9,11,'SUPPLIER','Payout Received','Business Officer settled Rs. 680 via Bank Transfer for Order #PB-9031-2.','PAYOUT',1,'READ','2026-12-11 08:35:01',NULL,NULL,NULL),(38,38,10,10,'SUPPLIER','Payout Received','Business Officer settled Rs. 510 via Bank Transfer for Order #PB-9031-3.','PAYOUT',0,'UNREAD','2026-12-11 08:35:05',NULL,NULL,NULL),(39,39,NULL,3,'SUPPLIER','ML Demand Alert','ML Forecast (Wedding Season | 2026-12-11): Your Orchid expected business is 1105 stems. Recommended stock: 1271 stems (1153 more stems needed).','FORECAST',1,'READ','2026-12-11 08:42:16',NULL,NULL,NULL),(40,40,NULL,3,'SUPPLIER','ML Demand Alert','ML Forecast (Wedding Season | 2026-12-11): Your Orchid expected business is 1105 stems. Recommended stock: 1271 stems (1153 more stems needed).','FORECAST',1,'READ','2026-12-11 08:50:40',NULL,NULL,NULL),(41,41,NULL,11,'SUPPLIER','ML Demand Alert','ML Forecast (Wedding Season | 2026-12-11): Your Orchid expected business is 1105 stems. Recommended stock: 1271 stems (1153 more stems needed).','FORECAST',1,'READ','2026-12-11 08:50:40',NULL,NULL,NULL),(42,42,NULL,3,'SUPPLIER','New Procurement Order','Procurement Purchase Order #PO-3: Please supply 446 stems of Rose for Wedding Season.','PROCUREMENT',1,'READ','2026-12-11 09:25:13',NULL,NULL,NULL),(43,43,10,10,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Carnation (PB-9031-3) 5/5 Ôÿà ÔÇö Good','REVIEW',0,'UNREAD','2026-12-11 10:45:51',3,4,'PB-9031-3'),(44,44,NULL,11,'SUPPLIER','Account Approved','Your supplier registration (Horton Plains Vallery Flora) has been approved! You can now log in to Petalio Blossom.','APPROVAL',1,'READ','2026-12-11 13:58:51',NULL,NULL,NULL),(52,52,17,8,'ALL','Order Preparing','Your floral order PB-2061-2 is now Preparing.','SYSTEM',1,'READ','2026-12-11 18:39:20',NULL,NULL,NULL),(53,53,15,8,'ALL','Order Preparing','Your floral order PB-3045-2 is now Preparing.','SYSTEM',1,'READ','2026-12-11 18:39:22',NULL,NULL,NULL),(54,54,12,7,'ALL','Order Preparing','Your floral order PB-2443 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-11 18:39:23',NULL,NULL,NULL),(55,55,17,8,'ALL','Order Dispatched','Your floral order PB-2061-2 is now Dispatched.','SYSTEM',1,'READ','2026-12-11 18:39:30',NULL,NULL,NULL),(56,56,17,8,'ALL','Order Delivered','Your floral order PB-2061-2 is now Delivered.','SYSTEM',1,'READ','2026-12-11 18:39:32',NULL,NULL,NULL),(57,57,15,8,'ALL','Order Preparing','Your floral order PB-3045-2 is now Preparing.','SYSTEM',1,'READ','2026-12-11 18:39:34',NULL,NULL,NULL),(58,58,15,8,'ALL','Order Preparing','Your floral order PB-3045-2 is now Preparing.','SYSTEM',1,'READ','2026-12-11 18:39:36',NULL,NULL,NULL),(59,59,15,8,'ALL','Order Dispatched','Your floral order PB-3045-2 is now Dispatched.','SYSTEM',1,'READ','2026-12-11 18:39:39',NULL,NULL,NULL),(60,60,15,8,'ALL','Order Delivered','Your floral order PB-3045-2 is now Delivered.','SYSTEM',1,'READ','2026-12-11 18:39:41',NULL,NULL,NULL),(61,61,12,7,'ALL','Order Dispatched','Your floral order PB-2443 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-11 18:39:44',NULL,NULL,NULL),(62,62,12,7,'ALL','Order Delivered','Your floral order PB-2443 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-11 18:39:46',NULL,NULL,NULL),(63,63,17,11,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Orchid (PB-2061-2) 5/5 ★ — \"superb!!!!\"','REVIEW',1,'READ','2026-12-11 18:41:06',4,2,'PB-2061-2'),(64,64,16,8,'ALL','Order Preparing','Your floral order PB-2061-1 is now Preparing.','SYSTEM',1,'READ','2026-12-12 04:30:41',NULL,NULL,NULL),(65,65,14,8,'ALL','Order Preparing','Your floral order PB-3045-1 is now Preparing.','SYSTEM',1,'READ','2026-12-12 04:30:42',NULL,NULL,NULL),(66,66,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:30:43',NULL,NULL,NULL),(67,67,16,8,'ALL','Order Dispatched','Your floral order PB-2061-1 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 04:30:46',NULL,NULL,NULL),(68,68,16,8,'ALL','Order Delivered','Your floral order PB-2061-1 is now Delivered.','SYSTEM',1,'READ','2026-12-12 04:30:47',NULL,NULL,NULL),(69,69,11,7,'ALL','Order Dispatched','Your floral order PB-1573 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-12 04:30:50',NULL,NULL,NULL),(70,70,14,8,'ALL','Order Dispatched','Your floral order PB-3045-1 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 04:30:53',NULL,NULL,NULL),(71,71,14,8,'ALL','Order Delivered','Your floral order PB-3045-1 is now Delivered.','SYSTEM',1,'READ','2026-12-12 04:30:54',NULL,NULL,NULL),(72,72,11,7,'ALL','Order Delivered','Your floral order PB-1573 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-12 04:30:55',NULL,NULL,NULL),(73,73,3,5,'ALL','Order Delivered','Your floral order ORD-1003 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-12 04:30:56',NULL,NULL,NULL),(74,74,1,5,'ALL','Order Dispatched','Your floral order ORD-1001 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-12 04:30:59',NULL,NULL,NULL),(75,75,1,5,'ALL','Order Delivered','Your floral order ORD-1001 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-12 04:31:01',NULL,NULL,NULL),(76,76,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:31:10',NULL,NULL,NULL),(77,77,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:31:13',NULL,NULL,NULL),(78,78,13,8,'ALL','Order Preparing','Your floral order PB-6699 is now Preparing.','SYSTEM',1,'READ','2026-12-12 04:31:27',NULL,NULL,NULL),(79,79,13,8,'ALL','Order Dispatched','Your floral order PB-6699 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 04:31:30',NULL,NULL,NULL),(80,80,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:31:38',NULL,NULL,NULL),(81,81,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:31:39',NULL,NULL,NULL),(82,82,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:31:42',NULL,NULL,NULL),(83,83,11,7,'ALL','Order Dispatched','Your floral order PB-1573 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-12 04:31:44',NULL,NULL,NULL),(84,84,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:31:47',NULL,NULL,NULL),(85,85,11,7,'ALL','Order Dispatched','Your floral order PB-1573 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-12 04:31:49',NULL,NULL,NULL),(86,86,11,7,'ALL','Order Delivered','Your floral order PB-1573 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-12 04:32:03',NULL,NULL,NULL),(87,87,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:32:09',NULL,NULL,NULL),(88,88,11,7,'ALL','Order Dispatched','Your floral order PB-1573 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-12 04:32:12',NULL,NULL,NULL),(89,89,11,7,'ALL','Order Delivered','Your floral order PB-1573 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-12 04:32:20',NULL,NULL,NULL),(90,90,11,7,'ALL','Order Preparing','Your floral order PB-1573 is now Preparing.','SYSTEM',0,'UNREAD','2026-12-12 04:32:27',NULL,NULL,NULL),(91,91,11,7,'ALL','Order Dispatched','Your floral order PB-1573 is now Dispatched.','SYSTEM',0,'UNREAD','2026-12-12 04:32:31',NULL,NULL,NULL),(92,92,11,7,'ALL','Order Delivered','Your floral order PB-1573 is now Delivered.','SYSTEM',0,'UNREAD','2026-12-12 04:32:35',NULL,NULL,NULL),(93,93,18,3,'SUPPLIER','New request PB-5284','Business Officer confirmed order #PB-5284. Please prepare: 1x Jasmine. Delivery date: 2026-12-12.','ORDER_REQUEST',1,'READ','2026-12-12 04:33:43',NULL,NULL,NULL),(94,94,16,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-2061-1) 5/5 ★ — \"niceee\"','REVIEW',1,'READ','2026-12-12 04:34:20',5,1,'PB-2061-1'),(95,95,18,8,'ALL','Order Preparing','Your floral order PB-5284 is now Preparing.','SYSTEM',1,'READ','2026-12-12 04:40:14',NULL,NULL,NULL),(96,96,18,8,'ALL','Order Dispatched','Your floral order PB-5284 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 04:40:17',NULL,NULL,NULL),(97,97,18,8,'ALL','Order Delivered','Your floral order PB-5284 is now Delivered.','SYSTEM',1,'READ','2026-12-12 04:40:25',NULL,NULL,NULL),(98,98,18,8,'ALL','Order Preparing','Your floral order PB-5284 is now Preparing.','SYSTEM',1,'READ','2026-12-12 04:44:19',NULL,NULL,NULL),(99,99,19,3,'SUPPLIER','New request PB-5682','Business Officer confirmed order #PB-5682. Please prepare: 1x Rose. Delivery date: 2026-12-12.','ORDER_REQUEST',1,'READ','2026-12-12 05:24:57',NULL,NULL,NULL),(100,100,19,8,'ALL','Order Preparing','Your floral order PB-5682 is now Preparing.','SYSTEM',1,'READ','2026-12-12 05:25:29',NULL,NULL,NULL),(101,101,19,8,'ALL','Order Dispatched','Your floral order PB-5682 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 05:25:31',NULL,NULL,NULL),(102,102,18,8,'ALL','Order Dispatched','Your floral order PB-5284 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 05:25:39',NULL,NULL,NULL),(103,103,19,8,'ALL','Order Delivered','Your floral order PB-5682 is now Delivered.','SYSTEM',1,'READ','2026-12-12 05:25:46',NULL,NULL,NULL),(104,104,18,8,'ALL','Order Delivered','Your floral order PB-5284 is now Delivered.','SYSTEM',1,'READ','2026-12-12 05:25:48',NULL,NULL,NULL),(105,105,19,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-5682) 5/5 ★ — \"suppperb♥️\"','REVIEW',1,'READ','2026-12-12 05:26:27',6,1,'PB-5682'),(106,106,19,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-5682) 5/5 ★ — \"good\"','REVIEW',1,'READ','2026-12-12 05:28:20',7,1,'PB-5682'),(107,107,19,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-5682) 5/5 ★ — \"good product\"','REVIEW',1,'READ','2026-12-12 05:43:56',8,1,'PB-5682'),(108,108,20,3,'SUPPLIER','New request PB-6884','Business Officer confirmed order #PB-6884. Please prepare: 1x Rose. Delivery date: 2026-12-12.','ORDER_REQUEST',1,'READ','2026-12-12 05:45:33',NULL,NULL,NULL),(109,109,20,8,'ALL','Order Preparing','Your floral order PB-6884 is now Preparing.','SYSTEM',1,'READ','2026-12-12 05:45:46',NULL,NULL,NULL),(110,110,20,8,'ALL','Order Dispatched','Your floral order PB-6884 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 05:45:49',NULL,NULL,NULL),(111,111,20,8,'ALL','Order Delivered','Your floral order PB-6884 is now Delivered.','SYSTEM',1,'READ','2026-12-12 05:45:51',NULL,NULL,NULL),(112,112,20,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-6884) 5/5 ★ — \"good\"','REVIEW',1,'READ','2026-12-12 05:46:45',9,1,'PB-6884'),(113,113,21,3,'SUPPLIER','New request PB-5200','Business Officer confirmed order #PB-5200. Please prepare: 1x Rose. Delivery date: 2026-12-12.','ORDER_REQUEST',1,'READ','2026-12-12 06:07:48',NULL,NULL,NULL),(114,114,21,8,'ALL','Order Preparing','Your floral order PB-5200 is now Preparing.','SYSTEM',1,'READ','2026-12-12 06:08:14',NULL,NULL,NULL),(115,115,21,8,'ALL','Order Dispatched','Your floral order PB-5200 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 06:08:16',NULL,NULL,NULL),(116,116,21,8,'ALL','Order Delivered','Your floral order PB-5200 is now Delivered.','SYSTEM',1,'READ','2026-12-12 06:08:25',NULL,NULL,NULL),(117,117,21,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-5200) 5/5 ★ — \"mmm\"','REVIEW',1,'READ','2026-12-12 06:09:01',10,1,'PB-5200'),(118,118,22,3,'SUPPLIER','New request PB-9262','Business Officer confirmed order #PB-9262. Please prepare: 1x Rose. Delivery date: 2026-12-12.','ORDER_REQUEST',1,'READ','2026-12-12 06:36:49',NULL,NULL,NULL),(119,119,22,8,'ALL','Order Preparing','Your floral order PB-9262 is now Preparing.','SYSTEM',1,'READ','2026-12-12 06:37:32',NULL,NULL,NULL),(120,120,22,8,'ALL','Order Dispatched','Your floral order PB-9262 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 06:37:34',NULL,NULL,NULL),(121,121,22,8,'ALL','Order Delivered','Your floral order PB-9262 is now Delivered.','SYSTEM',1,'READ','2026-12-12 06:37:49',NULL,NULL,NULL),(122,122,22,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-9262) 5/5 ★ — \"good\"','REVIEW',1,'READ','2026-12-12 06:38:35',11,1,'PB-9262'),(123,123,23,11,'SUPPLIER','New request PB-1109','Business Officer confirmed order #PB-1109. Please prepare: 1x Orchid, 1x Orchid. Delivery date: 2026-12-12.','ORDER_REQUEST',1,'READ','2026-12-12 06:51:35',NULL,NULL,NULL),(124,124,23,8,'ALL','Order Preparing','Your floral order PB-1109 is now Preparing.','SYSTEM',1,'READ','2026-12-12 06:51:44',NULL,NULL,NULL),(125,125,23,8,'ALL','Order Dispatched','Your floral order PB-1109 is now Dispatched.','SYSTEM',1,'READ','2026-12-12 06:51:54',NULL,NULL,NULL),(126,126,23,8,'ALL','Order Delivered','Your floral order PB-1109 is now Delivered.','SYSTEM',1,'READ','2026-12-12 06:52:00',NULL,NULL,NULL),(127,127,23,11,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Orchid (PB-1109) 5/5 ★ — \"goooood\"','REVIEW',1,'READ','2026-12-12 06:52:31',12,2,'PB-1109'),(128,128,24,3,'SUPPLIER','New request PB-3378','Business Officer confirmed order #PB-3378. Please prepare: 1x Rose. Delivery date: 2026-12-13.','ORDER_REQUEST',1,'READ','2026-12-13 05:15:43',NULL,NULL,NULL),(129,129,24,8,'ALL','Order Preparing','Your floral order PB-3378 is now Preparing.','SYSTEM',1,'READ','2026-12-13 05:16:13',NULL,NULL,NULL),(130,130,24,8,'ALL','Order Dispatched','Your floral order PB-3378 is now Dispatched.','SYSTEM',1,'READ','2026-12-13 05:16:18',NULL,NULL,NULL),(131,131,24,8,'ALL','Order Delivered','Your floral order PB-3378 is now Delivered.','SYSTEM',1,'READ','2026-12-13 05:16:19',NULL,NULL,NULL),(132,132,24,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-3378) 5/5 ★ — \"gpod\"','REVIEW',1,'READ','2026-12-13 05:16:55',13,1,'PB-3378'),(136,136,NULL,NULL,'OFFICER','New Flower Approval Request','Hakgala Highland Flora submitted new flower \"Dahlia\" (Seasonal, 250 stems @ Rs. 258/stem) for approval.','SYSTEM',0,'UNREAD','2026-12-13 07:53:08',NULL,24,NULL),(137,137,NULL,NULL,'ADMIN','New Flower Approval Request','Hakgala Highland Flora submitted new flower \"Dahlia\" (Seasonal, 250 stems @ Rs. 258/stem) for approval.','SYSTEM',0,'UNREAD','2026-12-13 07:53:08',NULL,24,NULL),(138,138,NULL,3,'SUPPLIER','New Flower Variety Approved','Your proposed variety \"Dahlia\" has been approved and is now live for customers!','SYSTEM',1,'READ','2026-12-13 07:56:02',NULL,24,NULL),(139,139,28,3,'SUPPLIER','New request PB-7390','Business Officer confirmed order #PB-7390. Please prepare: 87x Rose, 87x Rose. Delivery date: 2026-12-13.','ORDER_REQUEST',1,'READ','2026-12-13 08:05:49',NULL,NULL,NULL),(140,140,28,8,'ALL','Order Preparing','Your floral order PB-7390 is now Preparing.','SYSTEM',1,'READ','2026-12-13 08:06:06',NULL,NULL,NULL),(141,141,28,8,'ALL','Order Dispatched','Your floral order PB-7390 is now Dispatched.','SYSTEM',1,'READ','2026-12-13 08:06:08',NULL,NULL,NULL),(142,142,28,8,'ALL','Order Delivered','Your floral order PB-7390 is now Delivered.','SYSTEM',1,'READ','2026-12-13 08:06:59',NULL,NULL,NULL),(143,143,28,3,'SUPPLIER','New Customer Review','Sahas Hasaranga rated Rose (PB-7390) 5/5 ★ — \"good\"','REVIEW',1,'READ','2026-12-13 08:07:30',14,1,'PB-7390'),(144,144,NULL,3,'SUPPLIER','Low Stock Alert · Jasmine','Jasmine stock dropped to 20 stems (reorder level: 30). Please replenish stock.','LOW_STOCK',1,'READ','2026-12-13 08:17:09',NULL,21,NULL),(145,145,NULL,NULL,'OFFICER','New Flower Approval Request','Hakgala Highland Flora submitted new flower \"Chami\" (Seasonal, 250 stems @ Rs. 250/stem) for approval.','SYSTEM',0,'UNREAD','2026-12-13 09:01:31',NULL,25,NULL),(146,146,NULL,NULL,'ADMIN','New Flower Approval Request','Hakgala Highland Flora submitted new flower \"Chami\" (Seasonal, 250 stems @ Rs. 250/stem) for approval.','SYSTEM',0,'UNREAD','2026-12-13 09:01:31',NULL,25,NULL),(147,147,NULL,3,'SUPPLIER','New Flower Variety Approved','Your proposed variety \"Chami\" has been approved and is now live for customers!','SYSTEM',0,'UNREAD','2026-12-13 09:01:47',NULL,25,NULL),(148,148,NULL,3,'SUPPLIER','Out of Stock Alert · Rose','Rose is now OUT OF STOCK (0 stems remaining). Please restock promptly to avoid missed orders.','LOW_STOCK',0,'UNREAD','2026-12-13 09:03:18',NULL,1,NULL),(149,149,NULL,11,'SUPPLIER','Out of Stock Alert · Rose','Rose is now OUT OF STOCK (0 stems remaining). Please restock promptly to avoid missed orders.','LOW_STOCK',1,'READ','2026-12-13 09:27:12',NULL,1,NULL),(150,NULL,29,11,'SUPPLIER','New request PB-8251','Business Officer confirmed order #PB-8251. Please prepare: 200x Rose, 200x Rose. Delivery date: 2026-12-13.','ORDER_REQUEST',1,'READ','2026-12-13 09:27:30',NULL,NULL,NULL),(151,NULL,29,12,'ALL','Order Preparing','Your floral order PB-8251 is now Preparing.','SYSTEM',1,'READ','2026-12-13 09:28:37',NULL,NULL,NULL),(152,NULL,29,12,'ALL','Order Ready','Your floral order PB-8251 is now Ready.','SYSTEM',1,'READ','2026-12-13 09:28:41',NULL,NULL,NULL),(153,NULL,29,12,'ALL','Order Dispatched','Your floral order PB-8251 is now Dispatched.','SYSTEM',1,'READ','2026-12-13 09:30:19',NULL,NULL,NULL),(154,NULL,29,12,'ALL','Order Delivered','Your floral order PB-8251 is now Delivered.','SYSTEM',1,'READ','2026-12-13 09:30:21',NULL,NULL,NULL),(155,NULL,29,11,'SUPPLIER','Payout Received','Business Officer settled Rs. 59,500 via Bank Transfer for Order #PB-8251.','PAYOUT',1,'READ','2026-12-13 09:30:55',NULL,NULL,NULL),(156,156,29,11,'SUPPLIER','New Customer Review','pawani buddhini rated Rose (PB-8251) 5/5 ★ — \"tyg\"','REVIEW',0,'UNREAD','2026-12-13 09:31:42',15,1,'PB-8251');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `order_item_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `flower_id` int NOT NULL,
  `inventory_id` int DEFAULT NULL,
  `quantity` int NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `supplier_id` int DEFAULT NULL,
  PRIMARY KEY (`order_item_id`),
  KEY `order_id` (`order_id`),
  KEY `flower_id` (`flower_id`),
  KEY `inventory_id` (`inventory_id`),
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE,
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`flower_id`) REFERENCES `flowers` (`flower_id`),
  CONSTRAINT `order_items_ibfk_3` FOREIGN KEY (`inventory_id`) REFERENCES `inventory` (`inventory_id`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (1,1,4,4,45,320.00,NULL),(2,2,1,1,43,295.00,NULL),(3,2,9,9,15,1430.00,NULL),(4,3,3,3,10,850.00,NULL),(5,3,1,1,63,335.00,NULL),(6,3,8,8,23,980.00,NULL),(7,4,1,1,56,325.00,NULL),(8,4,14,14,10,385.00,NULL),(9,5,2,NULL,4,420.00,NULL),(10,6,2,NULL,5,400.00,NULL),(11,7,2,NULL,3,400.00,11),(12,7,1,NULL,2,350.00,3),(13,7,4,NULL,4,300.00,10),(14,8,1,NULL,3,350.00,3),(15,9,2,NULL,2,400.00,11),(16,10,4,NULL,2,300.00,10),(17,11,1,NULL,1,350.00,3),(18,12,2,NULL,1,400.00,11),(19,13,4,NULL,3,300.00,10),(20,14,1,NULL,1,350.00,3),(21,15,2,NULL,1,400.00,11),(22,16,1,NULL,1,350.00,3),(23,17,2,NULL,1,400.00,11),(24,18,21,NULL,1,180.00,3),(25,19,1,NULL,1,350.00,3),(26,20,1,NULL,1,350.00,3),(27,21,1,NULL,1,350.00,3),(28,22,1,NULL,1,350.00,3),(29,23,2,NULL,1,400.00,11),(30,24,1,NULL,1,350.00,3),(31,25,2,NULL,11,400.00,11),(32,26,2,NULL,1,420.00,3),(33,27,2,NULL,1,420.00,3),(34,28,1,NULL,87,350.00,3),(35,29,1,NULL,200,350.00,11);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `order_id` int NOT NULL AUTO_INCREMENT,
  `order_code` varchar(30) NOT NULL,
  `customer_id` int NOT NULL,
  `officer_id` int DEFAULT NULL,
  `supplier_id` int DEFAULT NULL,
  `order_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `season_event` varchar(50) DEFAULT 'Normal',
  `delivery_address` varchar(255) DEFAULT NULL,
  `delivery_city` varchar(50) DEFAULT 'Colombo',
  `payment_status` enum('UNPAID','PAID') DEFAULT 'UNPAID',
  `status` enum('PENDING','CONFIRMED','SHIPPED','DELIVERED','CANCELLED') DEFAULT 'PENDING',
  `fulfilment_status` varchar(50) DEFAULT 'Preparing',
  PRIMARY KEY (`order_id`),
  UNIQUE KEY `order_code` (`order_code`),
  KEY `customer_id` (`customer_id`),
  KEY `officer_id` (`officer_id`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `orders_ibfk_2` FOREIGN KEY (`officer_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (1,'ORD-1001',5,2,3,'2026-12-03 06:02:06','Normal',NULL,'Colombo','PAID','DELIVERED','Delivered'),(2,'ORD-1002',6,2,3,'2026-12-03 06:02:06','Normal',NULL,'Colombo','UNPAID','CANCELLED','Cancelled'),(3,'ORD-1003',5,2,3,'2026-12-03 06:02:06','Wedding Season',NULL,'Colombo','PAID','DELIVERED','Delivered'),(4,'ORD-1004',6,2,3,'2026-12-03 06:02:06','Valentine\'s Day',NULL,'Colombo','PAID','DELIVERED','Delivered'),(5,'PB-1293',7,NULL,3,'2026-12-11 07:32:24','Normal','Gally','Galle','PAID','CANCELLED','Cancelled'),(6,'PB-6381',7,NULL,11,'2026-12-11 07:39:00','Normal','Thjko','Tgjk','PAID','DELIVERED','Delivered'),(7,'PB-9362',7,NULL,11,'2026-12-11 07:59:25','Normal','Gjnvc','FD Fhj','PAID','CANCELLED','Cancelled'),(8,'PB-9031-1',7,NULL,3,'2026-12-11 08:30:26','Normal','Ftgvgg','Fggh','PAID','DELIVERED','Delivered'),(9,'PB-9031-2',7,NULL,11,'2026-12-11 08:30:26','Normal','Ftgvgg','Fggh','PAID','DELIVERED','Delivered'),(10,'PB-9031-3',7,NULL,10,'2026-12-11 08:30:26','Normal','Ftgvgg','Fggh','PAID','DELIVERED','Delivered'),(11,'PB-1573',7,NULL,3,'2026-12-11 13:54:37','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(12,'PB-2443',7,NULL,11,'2026-12-11 13:56:22','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(13,'PB-6699',8,NULL,10,'2026-12-11 13:58:13','Normal','Galle','Galle','PAID','SHIPPED','Dispatched'),(14,'PB-3045-1',8,NULL,3,'2026-12-11 14:01:24','Normal','Gallr','Galle','PAID','DELIVERED','Delivered'),(15,'PB-3045-2',8,NULL,11,'2026-12-11 14:01:24','Normal','Gallr','Galle','PAID','DELIVERED','Delivered'),(16,'PB-2061-1',8,NULL,3,'2026-12-11 18:36:30','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(17,'PB-2061-2',8,NULL,11,'2026-12-11 18:36:30','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(18,'PB-5284',8,NULL,3,'2026-12-11 18:46:05','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(19,'PB-5682',8,NULL,3,'2026-12-12 05:24:30','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(20,'PB-6884',8,NULL,3,'2026-12-12 05:44:58','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(21,'PB-5200',8,NULL,3,'2026-12-12 06:07:15','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(22,'PB-9262',8,NULL,3,'2026-12-12 06:36:15','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(23,'PB-1109',8,NULL,11,'2026-12-12 06:51:05','Normal','Galleg','Galle','PAID','DELIVERED','Delivered'),(24,'PB-3378',8,NULL,3,'2026-12-13 05:14:19','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(25,'PB-1093',8,NULL,11,'2026-12-13 07:27:02','Normal','Galle','Galle','PAID','PENDING','Pending'),(26,'PB-2819',8,NULL,3,'2026-12-13 07:29:46','Normal','Galle','Colombo','PAID','PENDING','Pending'),(27,'PB-1231',8,NULL,3,'2026-12-13 07:32:55','Normal','Galle','Colombo','PAID','PENDING','Pending'),(28,'PB-7390',8,NULL,3,'2026-12-13 08:05:07','Normal','Galle','Galle','PAID','DELIVERED','Delivered'),(29,'PB-8251',12,NULL,11,'2026-12-13 09:27:12','Normal','Galle','Galle','PAID','DELIVERED','Delivered');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `payment_id` int NOT NULL AUTO_INCREMENT,
  `invoice_id` int NOT NULL,
  `amount_paid` decimal(10,2) NOT NULL,
  `payment_method` enum('CARD','BANK_TRANSFER','CASH') NOT NULL,
  `payment_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `status` enum('SUCCESS','PENDING','FAILED') DEFAULT 'SUCCESS',
  `payment_reference` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`payment_id`),
  KEY `invoice_id` (`invoice_id`),
  CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`invoice_id`)
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (1,1,14400.00,'BANK_TRANSFER','2026-12-03 06:02:06','SUCCESS',NULL),(2,3,52145.00,'BANK_TRANSFER','2026-12-03 06:02:06','SUCCESS',NULL),(3,4,22050.00,'BANK_TRANSFER','2026-12-03 06:02:06','SUCCESS',NULL),(4,5,1880.00,'CARD','2026-12-11 07:32:24','SUCCESS','CARD-1796974341807'),(5,6,2200.00,'CARD','2026-12-11 07:39:00','SUCCESS','CARD-1796974738322'),(6,7,3300.00,'CARD','2026-12-11 07:59:25','SUCCESS','CARD-1796975963032'),(7,8,1250.00,'CARD','2026-12-11 08:30:26','SUCCESS','CARD-1796977824613'),(8,9,800.00,'CARD','2026-12-11 08:30:26','SUCCESS','CARD-1796977824613'),(9,10,600.00,'CARD','2026-12-11 08:30:26','SUCCESS','CARD-1796977824613'),(10,11,550.00,'CARD','2026-12-11 13:54:37','SUCCESS','CARD-1796997275413'),(11,12,600.00,'CARD','2026-12-11 13:56:22','SUCCESS','CARD-1796997380767'),(12,13,1100.00,'CARD','2026-12-11 13:58:13','SUCCESS','CARD-1796997491716'),(13,14,550.00,'CARD','2026-12-11 14:01:24','SUCCESS','CARD-1796997682456'),(14,15,400.00,'CARD','2026-12-11 14:01:24','SUCCESS','CARD-1796997682456'),(15,16,550.00,'CARD','2026-12-11 18:36:30','SUCCESS','CARD-1797014188386'),(16,17,400.00,'CARD','2026-12-11 18:36:30','SUCCESS','CARD-1797014188386'),(17,18,380.00,'CARD','2026-12-11 18:46:05','SUCCESS','CARD-1797014763405'),(18,19,550.00,'CARD','2026-12-12 05:24:30','SUCCESS','CARD-1797053069031'),(19,20,550.00,'CARD','2026-12-12 05:44:58','SUCCESS','CARD-1797054296440'),(20,21,550.00,'CARD','2026-12-12 06:07:15','SUCCESS','CARD-1797055633735'),(21,22,550.00,'CARD','2026-12-12 06:36:15','SUCCESS','CARD-1797057373470'),(22,23,600.00,'CARD','2026-12-12 06:51:05','SUCCESS','CARD-1797058263915'),(23,24,550.00,'CARD','2026-12-13 05:14:19','SUCCESS','CARD-1797138860424'),(24,25,4600.00,'CARD','2026-12-13 07:27:02','SUCCESS','CARD-1797146821876'),(25,26,620.00,'CARD','2026-12-13 07:29:46','SUCCESS','CARD-1797146985897'),(26,27,620.00,'CARD','2026-12-13 07:32:55','SUCCESS','CARD-1797147174636'),(27,28,30650.00,'CARD','2026-12-13 08:05:07','SUCCESS','CARD-1797149108517'),(28,29,70200.00,'CARD','2026-12-13 09:27:12','SUCCESS','CARD-1797154033060');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `place_orders`
--

DROP TABLE IF EXISTS `place_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `place_orders` (
  `place_order_id` int NOT NULL AUTO_INCREMENT,
  `inventory_id` int NOT NULL,
  `quantity` int NOT NULL,
  `unit_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `order_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `status` enum('PENDING','ACCEPTED','RECEIVED','REJECTED') DEFAULT 'PENDING',
  PRIMARY KEY (`place_order_id`),
  KEY `inventory_id` (`inventory_id`),
  CONSTRAINT `place_orders_ibfk_1` FOREIGN KEY (`inventory_id`) REFERENCES `inventory` (`inventory_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `place_orders`
--

LOCK TABLES `place_orders` WRITE;
/*!40000 ALTER TABLE `place_orders` DISABLE KEYS */;
INSERT INTO `place_orders` VALUES (1,1,500,280.00,'2026-12-03 06:02:06','ACCEPTED'),(2,3,200,650.00,'2026-12-03 06:02:06','PENDING'),(3,1,446,350.00,'2026-12-11 09:25:13','PENDING');
/*!40000 ALTER TABLE `place_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rating_reviews`
--

DROP TABLE IF EXISTS `rating_reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rating_reviews` (
  `review_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `flower_id` int DEFAULT NULL,
  `customer_id` int DEFAULT NULL,
  `rating` int DEFAULT NULL,
  `comment` text,
  `review_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`review_id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `rating_reviews_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`),
  CONSTRAINT `rating_reviews_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rating_reviews`
--

LOCK TABLES `rating_reviews` WRITE;
/*!40000 ALTER TABLE `rating_reviews` DISABLE KEYS */;
INSERT INTO `rating_reviews` VALUES (1,1,4,5,5,'Beautiful fresh carnations, delivered on time!','2026-12-03 06:02:06'),(2,4,1,6,4,'Lovely roses, slightly late delivery but quality was great.','2026-12-03 06:02:06'),(3,10,4,7,5,'Good','2026-12-11 10:33:11'),(4,17,2,8,5,'superb!!!!','2026-12-11 18:41:06'),(5,16,1,8,5,'niceee','2026-12-12 04:34:20'),(6,19,1,8,5,'suppperb♥️','2026-12-12 05:26:27'),(7,19,1,8,5,'good','2026-12-12 05:28:20'),(8,19,1,8,5,'good product','2026-12-12 05:43:56'),(9,20,1,8,5,'good','2026-12-12 05:46:45'),(10,21,1,8,5,'mmm','2026-12-12 06:09:01'),(11,22,1,8,5,'good','2026-12-12 06:38:35'),(12,23,2,8,5,'goooood','2026-12-12 06:52:31'),(13,24,1,8,5,'gpod','2026-12-13 05:16:55'),(14,28,1,8,5,'good','2026-12-13 08:07:30'),(15,29,1,12,5,'tyg','2026-12-13 09:31:42');
/*!40000 ALTER TABLE `rating_reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `supplier_flowers`
--

DROP TABLE IF EXISTS `supplier_flowers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier_flowers` (
  `supplier_flower_id` int NOT NULL AUTO_INCREMENT,
  `supplier_id` int NOT NULL,
  `supplier_user_id` int DEFAULT '3',
  `flower_id` int NOT NULL,
  `flower_name` varchar(120) DEFAULT '',
  `supply_price` decimal(10,2) NOT NULL,
  `supply_capacity` int DEFAULT '100',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `image_url` text,
  `approval_status` varchar(20) NOT NULL DEFAULT 'APPROVED',
  PRIMARY KEY (`supplier_flower_id`),
  UNIQUE KEY `unique_supplier_flower` (`supplier_id`,`flower_id`),
  KEY `flower_id` (`flower_id`),
  CONSTRAINT `supplier_flowers_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `supplier_flowers_ibfk_2` FOREIGN KEY (`flower_id`) REFERENCES `flowers` (`flower_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier_flowers`
--

LOCK TABLES `supplier_flowers` WRITE;
/*!40000 ALTER TABLE `supplier_flowers` DISABLE KEYS */;
INSERT INTO `supplier_flowers` VALUES (1,10,10,4,'Carnation',300.00,17991,'2026-12-11 05:51:48','2026-12-11 13:58:13',NULL,'APPROVED'),(2,11,11,2,'Orchid',400.00,0,'2026-12-11 06:00:30','2026-12-13 07:27:02',NULL,'APPROVED'),(3,3,3,1,'Rose',350.00,0,'2026-12-11 06:54:26','2026-12-13 09:03:18','/images/uploads/flower_1797152593837_c0a9dd3b.jpg','APPROVED'),(4,3,3,2,'Orchid',420.00,123,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(5,3,3,3,'Lily',830.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(6,3,3,4,'Carnation',300.00,18100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(7,3,3,5,'Chrysanthemum',240.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(8,3,3,6,'Gerbera',200.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(9,3,3,7,'Lisianthus',510.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(10,3,3,8,'Lavender',975.00,600,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(11,3,3,9,'Baby\'s Breath',1500.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(12,3,3,10,'Sunflower',270.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(13,3,3,11,'Tulip',710.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(14,3,3,12,'Hydrangea',1000.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(15,3,3,13,'Peony',1760.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(16,3,3,14,'Freesia',420.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(17,3,3,15,'Bird of Paradise',800.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(18,3,3,16,'Ranunculus',995.00,100,'2026-12-11 06:54:26','2026-12-13 09:03:18',NULL,'APPROVED'),(25,11,11,1,'Rose',350.00,0,'2026-12-13 06:54:53','2026-12-13 09:27:12','/images/uploads/flower_1797144893964_f3a29042.jpg','APPROVED'),(27,3,3,24,'Dahlia',258.00,250,'2026-12-13 07:53:08','2026-12-13 09:03:18','/images/uploads/flower_1797148388451_4773d46d.jpg','APPROVED'),(28,3,3,21,'Jasmine',180.00,99,'2026-12-13 08:17:09','2026-12-13 09:03:18',NULL,'APPROVED'),(29,3,3,25,'Chami',250.00,250,'2026-12-13 09:01:31','2026-12-13 09:03:18','/images/uploads/flower_1797152491601_a37a5f34.jpg','APPROVED'),(30,3,3,17,'Tuberose',265.00,100,'2026-12-13 09:03:18','2026-12-13 09:03:18',NULL,'APPROVED'),(31,3,3,18,'Eucalyptus',250.00,100,'2026-12-13 09:03:18','2026-12-13 09:03:18',NULL,'APPROVED'),(32,3,3,19,'Alstroemeria',280.00,100,'2026-12-13 09:03:18','2026-12-13 09:03:18',NULL,'APPROVED');
/*!40000 ALTER TABLE `supplier_flowers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `supplier_payments`
--

DROP TABLE IF EXISTS `supplier_payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier_payments` (
  `supplier_payment_id` int NOT NULL AUTO_INCREMENT,
  `place_order_id` int DEFAULT NULL,
  `order_id` int DEFAULT NULL,
  `supplier_id` int DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_method` enum('BANK_TRANSFER','CASH') DEFAULT 'BANK_TRANSFER',
  `reference_note` varchar(120) DEFAULT NULL,
  `payment_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `status` enum('PENDING','COMPLETED') DEFAULT 'COMPLETED',
  PRIMARY KEY (`supplier_payment_id`),
  KEY `place_order_id` (`place_order_id`),
  CONSTRAINT `supplier_payments_ibfk_1` FOREIGN KEY (`place_order_id`) REFERENCES `place_orders` (`place_order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier_payments`
--

LOCK TABLES `supplier_payments` WRITE;
/*!40000 ALTER TABLE `supplier_payments` DISABLE KEYS */;
INSERT INTO `supplier_payments` VALUES (1,1,NULL,3,140000.00,'BANK_TRANSFER',NULL,'2026-12-03 06:02:06','COMPLETED'),(2,2,NULL,3,130000.00,'BANK_TRANSFER',NULL,'2026-12-03 06:02:06','PENDING'),(3,NULL,8,3,892.50,'CASH','Order PB-9031-1 share','2026-12-11 08:34:58','COMPLETED'),(4,NULL,9,11,680.00,'BANK_TRANSFER','Order PB-9031-2 share','2026-12-11 08:35:01','COMPLETED'),(5,NULL,10,10,510.00,'BANK_TRANSFER','Order PB-9031-3 share','2026-12-11 08:35:05','COMPLETED'),(6,NULL,29,11,59500.00,'BANK_TRANSFER','2345','2026-12-13 09:30:54','COMPLETED');
/*!40000 ALTER TABLE `supplier_payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `supplier_place_orders`
--

DROP TABLE IF EXISTS `supplier_place_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplier_place_orders` (
  `supplier_place_order_id` int NOT NULL AUTO_INCREMENT,
  `supplier_id` int NOT NULL,
  `place_order_id` int NOT NULL,
  `status` enum('PENDING','ACCEPTED','REJECTED','FULFILLED') DEFAULT 'PENDING',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`supplier_place_order_id`),
  UNIQUE KEY `unique_supplier_place_order` (`supplier_id`,`place_order_id`),
  KEY `place_order_id` (`place_order_id`),
  CONSTRAINT `supplier_place_orders_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `supplier_place_orders_ibfk_2` FOREIGN KEY (`place_order_id`) REFERENCES `place_orders` (`place_order_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `supplier_place_orders`
--

LOCK TABLES `supplier_place_orders` WRITE;
/*!40000 ALTER TABLE `supplier_place_orders` DISABLE KEYS */;
INSERT INTO `supplier_place_orders` VALUES (1,3,1,'ACCEPTED','2026-12-03 06:02:06'),(2,4,1,'FULFILLED','2026-12-03 06:02:06'),(3,3,2,'PENDING','2026-12-03 06:02:06'),(4,3,3,'PENDING','2026-12-11 09:25:13');
/*!40000 ALTER TABLE `supplier_place_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `suppliers`
--

DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `suppliers` (
  `supplier_id` int NOT NULL,
  `supplier_code` varchar(30) DEFAULT NULL,
  `supplier_name` varchar(120) NOT NULL,
  `contact_number` varchar(20) NOT NULL,
  `city` varchar(60) DEFAULT 'Nuwara Eliya',
  `address` varchar(255) NOT NULL,
  `monthly_capacity` int DEFAULT '15000',
  `is_approved` tinyint(1) DEFAULT '0',
  `reg_payment_ref` varchar(120) DEFAULT NULL,
  `reg_payment_amount` decimal(10,2) DEFAULT NULL,
  `reg_payment_date` datetime DEFAULT NULL,
  `registered_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`supplier_id`),
  CONSTRAINT `suppliers_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `suppliers`
--

LOCK TABLES `suppliers` WRITE;
/*!40000 ALTER TABLE `suppliers` DISABLE KEYS */;
INSERT INTO `suppliers` VALUES (3,'SUP-2026-0003','Hakgala Highland Flora','+94 71 234 5678','Nuwara Eliya','Passara Road, Hakgala',22000,1,NULL,NULL,NULL,'2026-12-03 06:02:06'),(4,'SUP-2026-0004','Welimada Mist Orchid Nurseries','+94 77 345 6789','Welimada','Green Valley, Boralanda',14000,1,NULL,NULL,NULL,'2026-12-03 06:02:06'),(9,'SUP-2026-7801','tharushi','0776494646','Galle','Galle',0,1,'TXN-32525',2500.00,'2026-12-11 11:14:08','2026-12-11 05:44:07'),(10,'SUP-2026-3189','Ella Mountain Carnations','0764567890','Bandarawela','Bandarawela',0,1,'NULL',2500.00,'2026-12-11 11:17:44','2026-12-11 05:47:44'),(11,'SUP-2026-8716','Horton Plains Vallery Flora','0776789012','Nuwara Eliya','Nuwara Eliya',0,1,'NULL',2500.00,'2026-12-11 11:26:16','2026-12-11 05:56:16');
/*!40000 ALTER TABLE `suppliers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `role` enum('ADMIN','BUSINESS_OFFICER','CUSTOMER','SUPPLIER') NOT NULL,
  `status` enum('PENDING','ACTIVE','REJECTED') DEFAULT 'ACTIVE',
  `reset_token` varchar(255) DEFAULT NULL,
  `reset_token_expiry` datetime DEFAULT NULL,
  `reset_token_expires` datetime DEFAULT NULL,
  `redeemed_points` int DEFAULT '0',
  `bonus_wallet` decimal(10,2) DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Dr. K. Wickramasinghe','tharushidikkumbura727@gmail.com','$2b$10$ajBzuQ.Hc2xahF/z92ahj.Hso2j93t0mlOaeC8j/DTqXtglJWv6eK','+94 77 111 2233','ADMIN','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-03 06:02:06'),(2,'Anuki Perera','dikkumburatharushi@gmail.com','$2b$10$ajBzuQ.Hc2xahF/z92ahj.Hso2j93t0mlOaeC8j/DTqXtglJWv6eK','+94 77 123 4567','BUSINESS_OFFICER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-03 06:02:06'),(3,'Manjula Rajapaksha','sunil@ella.lk','$2b$10$wud.NG41rEAY30iDo2wRvuw8EwgLzzM0.sP4dcbXoE/20dRBaicUm','+94 71 234 5678','SUPPLIER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-03 06:02:06'),(4,'Gamini Disanayake','nimal@hakgala.lk','$2b$10$ajBzuQ.Hc2xahF/z92ahj.Hso2j93t0mlOaeC8j/DTqXtglJWv6eK','+94 77 345 6789','SUPPLIER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-03 06:02:06'),(5,'Dilshan Perera','dilshan@gmail.com','$2b$10$L1wd4huAWCiwchtGhoaPdOmV3ckCfrUfVqwUg2zbd4tx7VAoKDQES','+94 77 333 4455','CUSTOMER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-03 06:02:06'),(6,'Ananya Senanayake','ananya@gmail.com','$2b$10$ajBzuQ.Hc2xahF/z92ahj.Hso2j93t0mlOaeC8j/DTqXtglJWv6eK','+94 76 555 6677','CUSTOMER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-03 06:02:06'),(7,'Sahas Hasaranga','sahan@gmail.com','$2b$10$7OiLL9.cA69.5CWcToEEQeB9xUTi1wQ26x1e6QaOULpfsxuszplKW','0774228936','CUSTOMER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-03 09:00:13'),(8,'Sahas Hasaranga','sahassahas540@gmail.com','$2b$10$gdvoFDYLyBSa/1A8Db5xJeI9dGH0Mz.aSE.bIJJGKKLFkHZbVmrG6','0774228936','CUSTOMER','ACTIVE','104d89a068fd008bed358f1a0bad043cdb57f651906ccee3c7bcfa2c9a0223d5',NULL,'2026-12-13 11:35:19',500,500.00,'2026-12-11 05:13:30'),(9,'tharushi','tharushi@gmail.com','$2b$10$YMJm0e64fg93JTa4Y48FzO1I9ChFSfjNzg1TcL7wzWGUDmM3OLqBW','0776494646','SUPPLIER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-11 05:44:07'),(10,'Ella Mountain Carnations','ellamountaincarnation@gmail.com','$2b$10$ipnRrHd1VLtblZCPu/0WA.BBzD/mtdkXSUlyIeAoHjYjiqUaIF1ae','0764567890','SUPPLIER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-11 05:47:44'),(11,'Horton Plains Vallery Flora','hortonplainvalleryflora@gmail.com','$2b$10$ZJhSHSo0jvHPOg7bro7KpeSDW2tNjpaxB1p/25VSzH4MZ5fcY/ZAS','0776789012','SUPPLIER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-11 05:56:16'),(12,'pawani buddhini','pawanibuddhini@gmail.com','$2b$10$.WgFKVt1.e9gJZahqL6SpO7RwcA0NZjiIrRNAQ7FnMA5cuUznc8Zu','0774228936','CUSTOMER','ACTIVE',NULL,NULL,NULL,0,0.00,'2026-12-13 09:26:24');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wishlists`
--

DROP TABLE IF EXISTS `wishlists`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wishlists` (
  `wishlist_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `flower_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`wishlist_id`),
  UNIQUE KEY `unique_user_flower` (`user_id`,`flower_id`),
  KEY `idx_wishlist_user` (`user_id`),
  KEY `idx_wishlist_flower` (`flower_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wishlists`
--

LOCK TABLES `wishlists` WRITE;
/*!40000 ALTER TABLE `wishlists` DISABLE KEYS */;
INSERT INTO `wishlists` VALUES (8,8,1,'2026-12-13 08:26:36');
/*!40000 ALTER TABLE `wishlists` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'petalio_blossom'
--

--
-- Dumping routines for database 'petalio_blossom'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-13 15:19:31
