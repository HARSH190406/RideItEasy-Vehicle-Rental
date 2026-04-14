# RideITeasy - Smart Vehicle Rental System

A modern, full-stack vehicle rental management dashboard built with Node.js, Express, and SQLite. Featuring a dual-portal design for customers to book rides and for owners to manage fleet inventory.

## 🚀 Features

* **Customer Portal**: Browse available Cars, Bikes, and Scooties.
* **Smart Bookings**: Real-time inventory tracking preventing double-booking.
* **Dual Payment System**: Pay upfront online or pay-later at checkout.
* **Admin Dashboard**: Comprehensive dashboard showing live stats, booking logs, and earning insights.
* **Dynamic Inventory**: Admins can visually add (with image uploads) or delete vehicles directly from the dashboard.
* **Penalty Engine**: Automatically calculate late return fees based on the vehicle type.

## 🛠️ Technology Stack
* **Frontend**: HTML5, Vanilla JavaScript, Custom CSS (Design System)
* **Backend**: Node.js, Express.js
* **Database**: SQLite (built-in relational DB)
* **File Uploads**: Multer

## 📦 Setup Instructions

1. **Clone the repository:**
   ```bash
   git clone <your-repository-url>
   cd "dbms project"
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the application:**
   ```bash
   node server.js
   ```

4. **Access the application:**
   - **Customer Portal**: `http://localhost:3000/index.html` (Or directly log in via `login.html`)
   - **Admin Dashboard**: Log in at `login.html` using the Admin credentials to access `admin.html`.

## ⚙️ Initial Startup
On the very first run, the system will automatically initialize the `database.sqlite` file, build the schema, and populate the system with a default set of robust vehicle data and an admin account.
