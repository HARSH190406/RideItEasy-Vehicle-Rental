/**
 * RideITeasy - Real Backend Connected Script
 */

const vehicleGrid = document.getElementById('vehicleGrid');
const typeFilter = document.getElementById('typeFilter');
const priceFilter = document.getElementById('priceFilter');
const applyFiltersBtn = document.getElementById('applyFilters');

// Check Logged-in User
const user = JSON.parse(localStorage.getItem('user'));
if (user) {
  const loginLink = document.querySelector('header nav ul li a[href="login.html"]');
  if (loginLink) {
    loginLink.innerHTML = "Logout";
    loginLink.href = "#";
    loginLink.addEventListener('click', () => {
      localStorage.removeItem('user');
      window.location.reload();
    });
  }
}

let allVehicles = [];

/**
 * Fetch Vehicles from API
 */
async function loadVehicles() {
  try {
    const response = await fetch('http://localhost:3000/api/vehicles');
    const data = await response.json();
    allVehicles = data;
    displayVehicles(data);
  } catch (err) {
    vehicleGrid.innerHTML = '<p style="text-align: center; color: var(--danger-color); font-size: 1.5rem; text-shadow: none;">Server disconnected. Please start NodeJS server.</p>';
  }
}

/**
 * Display vehicles in the grid
 */
function displayVehicles(filteredVehicles) {
  if (!vehicleGrid) return;
  
  vehicleGrid.innerHTML = '';
  
  if (filteredVehicles.length === 0) {
    vehicleGrid.innerHTML = '<p style="text-align: center; width: 100%; grid-column: 1 / -1; font-size: 1.2rem;">No vehicles found matching your criteria.</p>';
    return;
  }

  filteredVehicles.forEach(vehicle => {
    const card = document.createElement('div');
    card.className = 'vehicle-card';
    
    // Determine status classes and text based on actual DB 'available' boolean field
    const statusText = vehicle.available ? "Available" : "Booked";
    const statusClass = vehicle.available ? "available" : "booked";
    const btnState = vehicle.available ? "" : "disabled";
    
    card.innerHTML = `
      <img src="${vehicle.image}" alt="${vehicle.model}" onerror="this.src='https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=400'">
      <div class="card-content">
        <span class="badge ${vehicle.type.toLowerCase()}">${vehicle.type}</span>
        <h3>${vehicle.model}</h3>
        <p>Status: <span class="status ${statusClass}">${statusText}</span></p>
        <span class="price">₹${vehicle.price} / hour</span>
        <button class="btn" ${btnState} onclick="bookVehicle(${vehicle.id}, '${vehicle.model}', ${vehicle.price})">
          ${vehicle.available ? 'Book Now' : 'Currently Unavailable'}
        </button>
      </div>
    `;
    vehicleGrid.appendChild(card);
  });
}

/**
 * Filter Data dynamically
 */
function filterData() {
  const type = typeFilter.value;
  const price = priceFilter.value;

  let filtered = allVehicles;

  // Filter by Type
  if (type !== 'all') {
    filtered = filtered.filter(v => v.type === type);
  }

  // Filter by Price range
  if (price !== 'all') {
    if (price === 'low') {
      filtered = filtered.filter(v => v.price <= 300);
    } else if (price === 'high') {
      filtered = filtered.filter(v => v.price > 300);
    }
  }

  displayVehicles(filtered);
}

/**
 * Triggered on 'Book Now'
 */
async function bookVehicle(id, model, price) {
  if (!user) {
    alert("Please sign in first to book a vehicle!");
    window.location.href = "login.html";
    return;
  }

  const hours = prompt(`How many hours do you want to rent the ${model} for?\nCost: ₹${price}/hour`, "2");
  const duration = parseInt(hours);
  
  if (!duration || duration <= 0) {
    alert("Invalid duration. Booking cancelled.");
    return;
  }

  const totalCost = duration * price;
  const paymentChoice = prompt(`Rent ${model} for ${duration} hours?\nTotal Cost: ₹${totalCost}\n\nType '1' to Pre-pay Online now.\nType '2' to Book now & Pay Later.\nType anything else to cancel.`, "1");

  let payment_timing;
  if (paymentChoice === "1") payment_timing = "Pre-pay";
  else if (paymentChoice === "2") payment_timing = "Pay Later";
  else {
    alert("Booking cancelled.");
    return;
  }

  let bank_name = null;
  let account_no = null;
  let account_holder = null;

  if (payment_timing === "Pre-pay") {
     bank_name = prompt(`Total payment required: ₹${totalCost}\n\nEnter your Bank Name:`, "State Bank of India");
     if (!bank_name) { alert("Booking cancelled."); return; }
     
     account_no = prompt("Enter your Account Number:");
     if (!account_no) { alert("Booking cancelled."); return; }
     
     account_holder = prompt("Enter Account Holder Name:");
     if (!account_holder) { alert("Booking cancelled."); return; }
  }

  try {
    const resp = await fetch('http://localhost:3000/api/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.id, vehicle_id: id, duration_hours: duration, payment_timing, bank_name, account_no, account_holder })
    });
    const data = await resp.json();
    if (resp.ok) {
      alert(data.message);
      loadVehicles(); // Refresh UI
    } else {
      alert("Error: " + data.error);
    }
  } catch(err) {
    alert("Failed to connect to the server.");
  }
}

// Event Listeners
if (applyFiltersBtn) {
  applyFiltersBtn.addEventListener('click', filterData);
}

// Initialization
window.addEventListener('DOMContentLoaded', () => {
  if (vehicleGrid) {
    loadVehicles();
  }
});
