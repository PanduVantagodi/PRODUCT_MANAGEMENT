CREATE DATABASE IF NOT EXISTS product_management_db;
USE product_management_db;

-- Spring Data JPA / Hibernate creates the products table from Product.java.
-- Reference schema:
CREATE TABLE IF NOT EXISTS products (
  product_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL
);
