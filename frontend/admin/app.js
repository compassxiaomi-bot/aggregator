document.addEventListener('DOMContentLoaded', () => {
  const customerList = document.getElementById('customer-list');

  // Fetch customer data from the backend
  fetch('/api/users')
    .then(response => response.json())
    .then(users => {
      users.forEach(user => {
        const userElement = document.createElement('div');
        userElement.classList.add('customer-card');
        userElement.innerHTML = `
          <h4>${user.display_name}</h4>
          <p><strong>Phone:</strong> ${user.phoneNumber}</p>
          <p><strong>Mi-Coins:</strong> ${user.miCoins}</p>
          <button onclick="editUser('${user._id}')">Edit</button>
          <button onclick="adjustCoins('${user._id}')">Adjust Coins</button>
          <hr>
        `;
        customerList.appendChild(userElement);
      });
    })
    .catch(error => {
      console.error('Error fetching customers:', error);
      customerList.innerHTML = '<p>Error loading customer data</p>';
    });
});

function editUser(userId) {
  // Implement the logic to open an edit modal or navigate to an edit page
  console.log(`Editing user: ${userId}`);
}

function adjustCoins(userId) {
  const amount = prompt('Enter the amount of Mi-Coins to add or subtract:');
  if (amount) {
    fetch(`/api/micoins/earn`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId, points: parseInt(amount), description: 'Manual adjustment by admin' }),
    })
    .then(response => response.json())
    .then(data => {
      alert(data.message);
      location.reload(); // Refresh the page to see the updated balance
    })
    .catch(error => {
      console.error('Error adjusting coins:', error);
      alert('Error adjusting coins');
    });
  }
}
