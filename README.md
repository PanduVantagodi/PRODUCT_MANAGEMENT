# Product Management System

A full-stack Product Management System built for Windows 11 using Spring Boot, Spring Data JPA, MySQL, HTML5, Bootstrap 5 and Vanilla JavaScript. The dashboard calls the REST API directly with `fetch()`; **Postman is not required**.

## Features
- Professional responsive dashboard with product count, total units, inventory value and low-stock count.
- Add, view, edit and delete products.
- Combined search in one request: product-name keyword, category **contains** (case-insensitive), minimum price, maximum price, exact/equal-to price and minimum quantity.
- Top-stock report.
- Server-side validation and clear error messages.
- MySQL persistence; no hardcoded in-memory product list.

## Product fields and rules
| Field | Rule |
|---|---|
| Product ID | Auto-generated integer |
| Product name | Required, up to 100 characters |
| Category | Required, up to 50 characters |
| Price | Greater than ₹0.00 |
| Quantity | Whole number, zero or greater |

## 1. Install the required software on Windows 11
1. Install **JDK 17** (or newer compatible JDK) and verify in Command Prompt: `java -version`.
2. Install **Spring Tool Suite 4 (STS)**. This project is a standard Maven Spring Boot project and opens directly in STS.
3. Install **MySQL Community Server** and **MySQL Workbench**. During installation, remember the MySQL root password.
4. Optional: install Git. Maven wrapper is included only if you add it yourself; STS can run the Maven project using its embedded Maven support.

## 2. Create the database
Open MySQL Workbench, connect to your local server and execute:

```sql
CREATE DATABASE product_management_db;
```

The application uses environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) and defaults to `root` with an empty password locally. Set `DB_PASSWORD` in your environment (or Run Configuration in STS) before starting, or copy `.env.example` for reference.
Hibernate creates/updates the `products` table automatically at application startup.

## 3. Import the project into Spring Tool Suite
1. Extract `Product-Management-System.zip` to a simple folder, for example `C:\SpringProjects\Product-Management-System`.
2. Open Spring Tool Suite.
3. Select **File → Import → Maven → Existing Maven Projects → Next**.
4. Browse to the extracted `Product-Management-System` folder.
5. Ensure `pom.xml` is selected, then click **Finish**.
6. Wait for Maven dependencies to download. If prompted, allow the project to update.

## 4. Run the application
1. In Package Explorer, open `src/main/java`.
2. Open `ProductManagementApplication.java`.
3. Right-click the file → **Run As → Spring Boot App**.
4. Wait for the STS Console to show that the application started on port `8080`.
5. Open Chrome or Edge and visit:

   `http://localhost:8080`

The dashboard is served by Spring Boot itself. Do not open `index.html` directly from File Explorer; use the localhost address so browser requests can reach the backend.

## 5. Use the dashboard (no Postman)
1. Click **Add product**.
2. Enter product name, category, price and quantity, then click **Save product**.
3. The product appears in the inventory table. Dashboard cards update automatically.
4. Use the pencil icon to edit or the trash icon to delete (confirmation appears).
5. Use **Category contains** to find partial category names, such as `elect` matching `Electronics`.
6. Enter a minimum price, maximum price or exact price and click **Apply filters**.
7. Combine filters. For example, category contains `electronics`, minimum price `500`, maximum price `5000`, minimum quantity `2`. All supplied conditions are applied together.
8. Click **Clear** to remove filters, or use **Top stock → View** to see the products with the highest quantities.
9. Refresh the page; data remains because it is stored in MySQL.

## Search examples
| Goal | Dashboard values | Search URL pattern |
|---|---|---|
| Price minimum | Min price = 500 | `/api/v1/products/search?minPrice=500` |
| Price maximum | Max price = 2500 | `/api/v1/products/search?maxPrice=2500` |
| Exact / equal-to price | Exact price = 999 | `/api/v1/products/search?exactPrice=999` |
| Category contains | Category contains = `phone` | `/api/v1/products/search?category=phone` |
| Combined search | Category `electronics`, min 500, max 5000 | `/api/v1/products/search?category=electronics&minPrice=500&maxPrice=5000` |

You can paste these GET URLs into a browser if desired. The normal workflow is through the dashboard.

## REST API reference
Base path: `/api/v1/products`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/products` | List all products |
| GET | `/api/v1/products/{id}` | Get one product |
| POST | `/api/v1/products` | Create product (201) |
| PUT | `/api/v1/products/{id}` | Update product |
| DELETE | `/api/v1/products/{id}` | Delete product (204) |
| GET | `/api/v1/products/search` | Combined filters |
| GET | `/api/v1/products/reports/top-stock?limit=5` | Highest stock quantities |

Combined search query parameters: `keyword`, `category`, `minPrice`, `maxPrice`, `exactPrice`, `minQuantity`. All provided filters are combined using AND logic. The exact-price filter can be used alone or with other filters.

## Project structure
```text
src/main/java/com/example/productmanagement/
  ProductManagementApplication.java
  controller/
    ProductController.java
    ApiExceptionHandler.java
  dto/
    ProductRequest.java
  entity/
    Product.java
  repository/
    ProductRepository.java
  service/
    ProductService.java
    ProductNotFoundException.java
src/main/resources/
  application.properties
  static/
    index.html
    css/style.css
    js/app.js
```

## Troubleshooting
- **Port 8080 already in use:** stop the other application or change `server.port=8081` in `application.properties`; then visit `http://localhost:8081`.
- **Access denied for MySQL:** check the username/password in `application.properties`.
- **Unknown database:** create `product_management_db` in Workbench and restart.
- **Dashboard says backend unavailable:** make sure the Spring Boot app is running and visit the dashboard using `http://localhost:8080`.
- **Bootstrap icons/styles do not load:** the page uses Bootstrap CDN links, so ensure your computer has internet access. Core backend functionality and forms remain local.

## Cloud Deployment (Render + Free Cloud MySQL)

This repository includes a `Dockerfile`, `render.yaml`, and `/actuator/health` endpoint ready for Render.

1. **Create a free MySQL database** on [Aiven](https://aiven.io/) or [TiDB Cloud](https://tidbcloud.com/).
2. **Create a Web Service on [Render](https://render.com/)**:
   - Connect `PanduVantagodi/PRODUCT_MANAGEMENT` (branch `main`).
   - Runtime: **Docker** (auto-detected from `Dockerfile`), Health Check Path: `/actuator/health`.
   - Set environment variables:
     - `DB_URL`: `jdbc:mysql://<HOST>:<PORT>/<DB_NAME>?sslMode=REQUIRED&serverTimezone=Asia/Kolkata`
     - `DB_USERNAME`: your cloud MySQL username
     - `DB_PASSWORD`: your cloud MySQL password
3. Deploy and open your `https://<service>.onrender.com` URL.

## Notes
This is a learning/mini-project starter. Before production deployment, configure secrets outside source control, add authentication/authorization, and use database migrations/backups.

##DashBoard

<img width="1862" height="910" alt="DashBoard" src="https://github.com/user-attachments/assets/e086f368-cf73-494e-be6f-4db033061883" />

##View Products

<img width="1852" height="900" alt="View" src="https://github.com/user-attachments/assets/8e1e3eb8-92c8-44bb-adaa-23b3cac8f01c" />

##Add Products

<img width="1867" height="907" alt="ADD" src="https://github.com/user-attachments/assets/9adb28f0-6c4c-4ec2-840c-44a1bea7883a" />

##Product Inventory

<img width="1870" height="902" alt="Product" src="https://github.com/user-attachments/assets/98f573fe-6f68-4ed6-a07c-a54477c4cf9e" />

##Deploy URL

https://productmanagement-production-c1db69d9.up.railway.app/







