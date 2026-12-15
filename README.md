# Enterprise Retail E-Commerce Platform

> A production-ready, scalable Full-Stack E-Commerce Platform built using **Spring Boot, React, Angular, PostgreSQL, Redis and Docker**. Designed with modern software engineering principles, clean architecture, secure authentication, and enterprise-grade backend practices.

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F)
![React](https://img.shields.io/badge/React-19-61DAFB)
![Angular](https://img.shields.io/badge/Angular-22-DD0031)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791)
![Redis](https://img.shields.io/badge/Redis-Cache-red)
![Docker](https://img.shields.io/badge/Docker-Container-blue)

---

# Overview

Enterprise E-Commerce Platform is a complete full-stack shopping application built to demonstrate real-world software engineering practices used in modern technology companies.

Unlike beginner CRUD applications, this project focuses on scalability, clean architecture, backend optimization, secure authentication, database normalization, caching, containerization, smart product discovery, and production deployment.

The project mimics the architecture used in enterprise e-commerce systems while maintaining a clean and modular codebase suitable for SDE interviews and portfolio projects.

---

# Features

## Authentication

- JWT Authentication
- Secure Login
- Secure Registration
- Password Hashing (bcrypt)
- Protected Routes
- Role-Based Access Control
- Token Validation

---

## Product Management

- Browse Products
- Product Search
- Category Filtering
- Product Details
- Pagination
- Image Support
- Product Ratings
- Inventory Tracking

---

## Shopping Cart

- Add to Cart
- Remove Items
- Update Quantity
- Persistent Cart
- Cart Price Calculation

---

## Wishlist

- Add Products
- Remove Products
- View Wishlist

---

## Orders

- Place Order
- Order History
- Order Details
- Order Status
- Purchase Tracking

---

## Admin Dashboard

- Dashboard Analytics
- User Management
- Product CRUD
- Category CRUD
- Inventory Management
- Order Management
- Sales Statistics

---

## Smart Discovery

- Natural-language search (e.g. "running shoes under 150" searches for sneakers with a $150 price cap)
- Category, price and sort filters kept in the URL, so filtered pages can be shared
- Popular products (based on product view counts) and related products on each product page
- Light and dark themes, following the system setting by default

---

## Backend Features

- Spring Boot REST APIs
- Spring Data JPA / Hibernate
- Spring Security with JWT
- PostgreSQL Database
- Redis Caching
- Dependency Injection
- Modular Architecture
- API Validation
- Error Handling
- Logging
- Environment Configuration

---

## Frontend Features

- React (Vite) on port 80
- Angular (standalone components) on port 81
- React Router / Angular Router
- Axios / Angular HttpClient
- Responsive Design
- Modern UI
- Reusable Components
- Loading States
- Toast Notifications
- Protected Pages

---

# System Architecture

```text
     React Frontend (:80)    Angular Frontend (:81)
                 │                 │
                 └────────┬────────┘
                          ▼
            Spring Boot REST API (:8080)
            Spring Security + JWT, JPA
                          │
                ┌─────────┴─────────┐
                ▼                   ▼
           PostgreSQL           Redis Cache
```

---

# Tech Stack

## Frontend

- React 19 + Vite
- Angular 22
- React Router / Angular Router
- Axios
- Tailwind CSS
- Recharts

---

## Backend

- Java 21
- Spring Boot 3.5
- Spring Data JPA / Hibernate
- Spring Security
- JWT (jjwt)
- Bean Validation
- Stripe, ZXing (barcodes), Apache POI / OpenPDF (exports)
- springdoc OpenAPI (Swagger UI)
- H2 (dev profile)

---

## Database

- PostgreSQL

---

## Caching

- Redis

---

## DevOps

- Docker
- Docker Compose
- Git
- GitHub

---

# Project Structure

```text
enterprise-ecommerce/

│
├── backend/
│   ├── src/main/java/com/enterprise/ecommerce/
│   │   ├── config/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── exception/
│   │   ├── model/
│   │   ├── repository/
│   │   ├── security/
│   │   └── service/
│   ├── src/main/resources/application.yml
│   └── pom.xml
│
├── frontend/              (React + Vite)
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
│
├── frontend-angular/      (Angular)
│   └── src/app/
│       ├── components/
│       ├── guards/
│       ├── interceptors/
│       ├── pages/
│       └── services/
│
├── README.md
└── docker-compose.yml
```

---

# Authentication Flow

```text
User Login
      │
      ▼
Spring Security Authentication
      │
      ▼
Password Verification
      │
      ▼
JWT Token Generation
      │
      ▼
Protected API Access
```

---

# Database Design

Main entities include:

- Users
- Products
- Categories
- Orders
- Order Items
- Cart
- Wishlist
- Reviews

Relationships are normalized to reduce redundancy and improve scalability.

---

# API Highlights

## Authentication

```http
POST /register
POST /login
GET /me
```

## Products

```http
GET /products
GET /products/{id}
POST /products
PUT /products/{id}
DELETE /products/{id}
```

## Categories

```http
GET /categories
POST /categories
```

## Cart

```http
GET /cart
POST /cart/add
DELETE /cart/remove
```

## Orders

```http
POST /orders
GET /orders
GET /orders/{id}
```

---

# Product Discovery

Current discovery features are rule-based:

- Search prompts are matched against product keywords to build a catalog query
- The Frequently Viewed list ranks products by how often they are opened
- Category, brand, price and sort filters narrow the catalog

A machine-learning recommendation engine is listed under Future Enhancements.

---

# Installation

## Clone Repository

```bash
git clone https://github.com/Yuvi-Sharma07/Enterprise-Retail-E-Commerce-Platform.git

cd Enterprise-Retail-E-Commerce-Platform
```

---

## Backend Setup

```bash
cd backend

./mvnw spring-boot:run
```

Requires Java 21. The default `dev` profile uses an in-memory H2 database, so no PostgreSQL or Redis is needed locally. The API runs on http://localhost:8080 and Swagger UI on http://localhost:8080/swagger-ui.html.
```

---

## Frontend Setup

Requires Node.js 22.22+ (or 24.15+).

React:

```bash
cd frontend

npm install

npm run dev
```

Angular:

```bash
cd frontend-angular

npm install

npm start
```

---

## Environment Variables

The `prod` profile (used by Docker) reads these variables:

```env
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/ecomm
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=postgres

SPRING_DATA_REDIS_HOST=localhost
SPRING_DATA_REDIS_PORT=6379
SPRING_DATA_REDIS_PASSWORD=
SPRING_DATA_REDIS_SSL_ENABLED=false

JWT_SECRET=your_long_random_secret
CORS_ALLOWED_ORIGINS=http://localhost,http://localhost:81

STRIPE_SECRET_KEY=
MAIL_HOST=smtp.gmail.com
MAIL_USERNAME=
MAIL_PASSWORD=
```

The React app reads `VITE_API_URL` at build time (default `http://localhost:8080`).

---

# Docker

Run the entire application using Docker Compose.

```bash
docker-compose up --build
```

- React frontend: http://localhost
- Angular frontend: http://localhost:81
- Backend API: http://localhost:8080

## Demo Accounts

The backend seeds these accounts on first start:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@ecomm.com | admin123 |
| Warehouse Manager | manager@ecomm.com | manager123 |
| Supplier | supplier@ecomm.com | supplier123 |
| Customer | customer@ecomm.com | customer123 |

New customers, suppliers and warehouse managers can sign up from the Register page. Admin accounts cannot be self-registered.

The login page has one-click buttons that fill in each demo account.

### Seed data

On first start the backend also seeds 31 products across 7 categories, two warehouses, two suppliers with sample purchase orders, and the coupons `SUMMER20` (20% off) and `WELCOME10` ($10 off). Product photos are bundled with the backend under `backend/src/main/resources/static/images/products/` and served at `/images/products/...`, so they load without any external image host.

The seeder only runs when the database has no products. To reseed after pulling catalog changes, remove the database volume:

```bash
docker-compose down -v
docker-compose up --build
```

---

# Future Enhancements

- Stripe Payment Gateway
- Razorpay Integration
- Elasticsearch
- Kafka Event Streaming
- Kubernetes Deployment
- CI/CD Pipeline
- Microservices Architecture
- GraphQL API
- AI Chatbot (LLM-backed shopping assistant)
- AI Product Recommendation Engine (collaborative filtering / hybrid ranking)
- Fraud Detection
- Deep Learning Recommendation Engine
- Real-Time Notifications
- Email Verification
- Social Login
- Product Reviews with Sentiment Analysis

---

# Testing

```bash
cd backend && ./mvnw test
```

- Unit tests (JUnit 5, Mockito) for authentication and order services
- Spring Boot application context test

---

# Screenshots

```text
screenshots/

Home Page
Products Page
Product Details
Shopping Cart
Checkout
Orders
Admin Dashboard
Analytics
```

Replace this section with actual screenshots after deployment.

---

# Learning Outcomes

This project demonstrates practical experience with:

- Full-Stack Web Development
- REST API Design
- Authentication & Authorization
- Database Design
- ORM with Spring Data JPA / Hibernate
- Backend Architecture
- Caching using Redis
- Docker Containerization
- Git Workflow
- Scalable Software Engineering
- Enterprise Project Structure

---

# Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a new feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a Pull Request.

---

# Author

**Yuvraj Sharma**

Computer Science Student | Backend Developer | AI Enthusiast | Full Stack Developer

If you found this project useful, consider giving it a star on GitHub.
