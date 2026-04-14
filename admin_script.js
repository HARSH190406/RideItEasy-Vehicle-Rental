/**
 * RideITeasy - Admin Panel Logic
 */

// Format text depending on Time Left logic
function checkTimeLeft(endTimeStr) {
  const end = new Date(endTimeStr);
  const now = new Date();
  
  const diffMs = end - now;
  const isOverdue = diffMs < 0;
  
  const diffMins = Math.abs(Math.floor(diffMs / 1000 / 60));
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  
  if (isOverdue) {
    return `<span class="time-overdue">Overdue by ${hrs}h ${mins}m!</span>`;
  } else {
    return `<span class="time-left">${hrs}h ${mins}m left</span>`;
  }
}

async function loadAdminData() {
  const statsEarnings = document.getElementById('statsEarnings');
  const statsBooked = document.getElementById('statsBooked');
  const statsAvailable = document.getElementById('statsAvailable');
  const adminBookingTable = document.getElementById('adminBookingTable');
  const adminVehicleTable = document.getElementById('adminVehicleTable');
  const adminPaymentsTable = document.getElementById('adminPaymentsTable');

  try {
    // 1. Load Stats
    const statsResp = await fetch('http://localhost:3000/api/admin/stats');
    const stats = await statsResp.json();
    if (statsEarnings) statsEarnings.innerText = `₹${stats.total_earnings}`;
    if (statsBooked) statsBooked.innerText = stats.booked_vehicles;
    if (statsAvailable) statsAvailable.innerText = stats.available_vehicles;

    // 2. Load Bookings
    if (adminBookingTable) {
      const bookResp = await fetch('http://localhost:3000/api/admin/bookings');
      const bookings = await bookResp.json();
      adminBookingTable.innerHTML = '';
      
      if (bookings.length === 0) {
        adminBookingTable.innerHTML = `<tr><td colspan="8" style="text-align:center;">No bookings found.</td></tr>`;
      } else {
        bookings.forEach(b => {
          const timeRender = b.status === 'Active' ? checkTimeLeft(b.end_time) : '<span style="color:#aaa;">Completed</span>';
          
          adminBookingTable.innerHTML += `
            <tr>
              <td>B${b.booking_id}</td>
              <td>
                <strong>${b.customer_name}</strong><br>
                <small style="color:#777;">Age: ${b.age} | ${b.email}</small>
              </td>
              <td>+91 ${b.contact}</td>
              <td>${b.vehicle_booked}</td>
              <td>₹${b.total_cost}</td>
              <td>${timeRender}</td>
              <td><span class="status ${b.status === 'Active' ? 'available' : 'booked'}">${b.status}</span></td>
              <td>
                <div class="action-btns">
                  ${b.status === 'Active' ? `<button class="btn btn-small" onclick="returnVehicle(${b.booking_id})">Return</button>` : `<button class="btn btn-small btn-outline" disabled>Returned</button>`}
                </div>
              </td>
            </tr>
          `;
        });
      }
    }

    // 3. Load Inventory (with image thumbnails and delete buttons)
    if (adminVehicleTable) {
      const vehResp = await fetch('http://localhost:3000/api/vehicles');
      const vehicles = await vehResp.json();
      adminVehicleTable.innerHTML = '';

      vehicles.forEach(v => {
        const imgSrc = v.image ? v.image : '';
        const imgHtml = imgSrc
          ? `<img src="${imgSrc}" alt="${v.model}" class="vehicle-thumb">`
          : `<span class="no-image-badge">No Image</span>`;

        adminVehicleTable.innerHTML += `
          <tr>
            <td>${v.id}</td>
            <td>${imgHtml}</td>
            <td><strong>${v.model}</strong></td>
            <td><span class="badge ${v.type.toLowerCase()}">${v.type}</span></td>
            <td>₹${v.price}</td>
            <td><span class="status ${v.available ? 'available' : 'booked'}">${v.available ? 'Available' : 'Booked'}</span></td>
            <td>
              <div class="action-btns">
                <button class="btn btn-small btn-danger" onclick="deleteVehicle(${v.id}, '${v.model.replace(/'/g, "\\'")}')">🗑️ Delete</button>
              </div>
            </td>
          </tr>
        `;
      });
    }

    // 4. Load Payments
    if (adminPaymentsTable) {
      const payResp = await fetch('http://localhost:3000/api/admin/payments');
      const payments = await payResp.json();
      adminPaymentsTable.innerHTML = '';

      if(payments.length === 0) {
        adminPaymentsTable.innerHTML = '<tr><td colspan="7" style="text-align:center;">No payments found.</td></tr>';
      } else {
        payments.forEach(p => {
          let bankInfo = p.bank_name ? `<strong>Bank:</strong> ${p.bank_name}<br><small><strong>A/C:</strong> ${p.account_no}</small><br><small><strong>Name:</strong> ${p.account_holder}</small>` : `<span style="color:#777;">Pay Later (Counter)</span>`;
          if(p.payment_timing === 'Pay Later' && p.status === 'Paid') {
             bankInfo = `<span style="color:var(--success-color);">Paid Locally</span>`;
          }

          adminPaymentsTable.innerHTML += `
            <tr>
              <td>P${p.id}</td>
              <td>${p.customer_name}</td>
              <td>B${p.booking_id}</td>
              <td>₹${p.amount}</td>
              <td>${p.payment_timing}</td>
              <td><span class="status ${p.status === 'Paid' ? 'available' : 'booked'}">${p.status}</span></td>
              <td>${bankInfo}</td>
            </tr>
          `;
        });
      }
    }

  } catch (err) {
    alert("Lost connection to Admin Database Server");
  }
}

async function returnVehicle(bookingId) {
  if (confirm(`Mark Booking B${bookingId} as complete? The vehicle will become available again.`)) {
    try {
      const res = await fetch('http://localhost:3000/api/return', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_id: bookingId })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        loadAdminData(); // Refresh Tables
      } else alert(data.error);
    } catch(err) {
      alert("Network Error.");
    }
  }
}

// Delete Vehicle
async function deleteVehicle(vehicleId, vehicleName) {
  if (confirm(`Are you sure you want to permanently delete "${vehicleName}" from the fleet? This action cannot be undone.`)) {
    try {
      const res = await fetch(`http://localhost:3000/api/admin/vehicles/${vehicleId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok) {
        showFormMessage(data.message, 'success');
        loadAdminData();
      } else {
        showFormMessage(data.error, 'error');
      }
    } catch(err) {
      showFormMessage('Network Error. Could not delete vehicle.', 'error');
    }
  }
}

// Show status message
function showFormMessage(text, type) {
  const msgEl = document.getElementById('addVehicleMsg');
  if (!msgEl) return;
  msgEl.textContent = text;
  msgEl.className = 'form-message ' + (type === 'success' ? 'msg-success' : 'msg-error');
  msgEl.style.display = 'block';
  setTimeout(() => { msgEl.style.display = 'none'; }, 5000);
}

// Add Vehicle Form + Image Upload Logic
function setupAddVehicleForm() {
  const form = document.getElementById('addVehicleForm');
  const fileInput = document.getElementById('vehicleImage');
  const uploadArea = document.getElementById('imageUploadArea');
  const placeholder = document.getElementById('uploadPlaceholder');
  const previewDiv = document.getElementById('uploadPreview');
  const previewImg = document.getElementById('previewImg');
  const removeBtn = document.getElementById('removeImageBtn');

  if (!form) return;

  // Click to upload
  uploadArea.addEventListener('click', (e) => {
    if (e.target === removeBtn || e.target.closest('.remove-image-btn')) return;
    fileInput.click();
  });

  // Preview on file select
  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      showPreview(fileInput.files[0]);
    }
  });

  // Drag and Drop
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });
  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      fileInput.files = e.dataTransfer.files;
      showPreview(e.dataTransfer.files[0]);
    }
  });

  // Remove image
  removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.value = '';
    previewDiv.style.display = 'none';
    placeholder.style.display = 'flex';
  });

  function showPreview(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImg.src = e.target.result;
      placeholder.style.display = 'none';
      previewDiv.style.display = 'block';
    };
    reader.readAsDataURL(file);
  }

  // Form Submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const model = document.getElementById('vehicleModel').value.trim();
    const type = document.getElementById('vehicleType').value;
    const price = document.getElementById('vehiclePrice').value;
    const imageFile = fileInput.files[0];

    if (!model || !type || !price) {
      showFormMessage('Please fill in all required fields.', 'error');
      return;
    }

    const addBtn = document.getElementById('addVehicleBtn');
    const addBtnText = document.getElementById('addBtnText');
    addBtn.disabled = true;
    addBtnText.textContent = 'Adding...';

    try {
      const formData = new FormData();
      formData.append('model', model);
      formData.append('type', type);
      formData.append('price', price);
      if (imageFile) {
        formData.append('vehicleImage', imageFile);
      }

      const res = await fetch('http://localhost:3000/api/admin/vehicles', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (res.ok) {
        showFormMessage(`✅ ${data.message}`, 'success');
        form.reset();
        fileInput.value = '';
        previewDiv.style.display = 'none';
        placeholder.style.display = 'flex';
        loadAdminData(); // Refresh everything
      } else {
        showFormMessage(`❌ ${data.error}`, 'error');
      }
    } catch(err) {
      showFormMessage('❌ Network error. Make sure the server is running.', 'error');
    } finally {
      addBtn.disabled = false;
      addBtnText.textContent = 'Add Vehicle to Fleet';
    }
  });
}

window.addEventListener('DOMContentLoaded', () => {
  // Check if owner is logged in
  const userStr = localStorage.getItem('user');
  if (userStr) {
    const userObj = JSON.parse(userStr);
    if (userObj.role !== 'owner') {
      alert("Unauthorized Access!");
      window.location.href = "login.html";
    } else {
      loadAdminData();
      setupAddVehicleForm();
    }
  } else {
    window.location.href = "login.html";
  }
});
