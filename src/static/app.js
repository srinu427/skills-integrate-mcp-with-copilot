document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Auth elements
  const authSection = document.getElementById("auth-section");
  const userInfo = document.getElementById("user-info");
  const loginForm = document.getElementById("login-form");
  const userEmail = document.getElementById("user-email");
  const userRoleSpan = document.getElementById("user-role");
  const logoutBtn = document.getElementById("logout-btn");
  const loginEmail = document.getElementById("login-email");
  const loginPassword = document.getElementById("login-password");
  const loginBtn = document.getElementById("login-btn");
  const registerBtn = document.getElementById("register-btn");
  const authMessage = document.getElementById("auth-message");

  let currentUser = null;
  let userRole = null;

  // Auth state listener
  onAuthStateChanged(window.firebaseAuth, async (user) => {
    currentUser = user;
    if (user) {
      userEmail.textContent = user.email;
      // Get user role (simplified - in real app, fetch from database)
      userRole = getUserRole(user.email);
      userRoleSpan.textContent = `(${userRole})`;
      userInfo.classList.remove("hidden");
      loginForm.classList.add("hidden");
      // Show signup form
      document.getElementById("signup-container").classList.remove("hidden");
      // Show activities
      fetchActivities();
    } else {
      userInfo.classList.add("hidden");
      loginForm.classList.remove("hidden");
      document.getElementById("signup-container").classList.add("hidden");
      activitiesList.innerHTML = "<p>Please log in to view activities.</p>";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';
    }
  });

  // Simple role determination (in real app, use custom claims or database)
  function getUserRole(email) {
    if (email.includes("admin")) return "Admin";
    if (email.includes("club")) return "Club Admin";
    return "Student";
  }

  // Login handler
  loginBtn.addEventListener("click", async () => {
    const email = loginEmail.value;
    const password = loginPassword.value;
    try {
      await signInWithEmailAndPassword(window.firebaseAuth, email, password);
      authMessage.textContent = "";
    } catch (error) {
      authMessage.textContent = error.message;
    }
  });

  // Register handler
  registerBtn.addEventListener("click", async () => {
    const email = loginEmail.value;
    const password = loginPassword.value;
    try {
      await createUserWithEmailAndPassword(window.firebaseAuth, email, password);
      authMessage.textContent = "Registration successful!";
    } catch (error) {
      authMessage.textContent = error.message;
    }
  });

  // Logout handler
  logoutBtn.addEventListener("click", async () => {
    await signOut(window.firebaseAuth);
  });

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft =
          details.max_participants - details.participants.length;

        // Create participants HTML with delete icons instead of bullet points
        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
              <h5>Participants:</h5>
              <ul class="participants-list">
                ${details.participants
                  .map(
                    (email) => {
                      const canDelete = userRole === "Admin" || userRole === "Club Admin" || email === currentUser.email;
                      return `<li><span class="participant-email">${email}</span>${canDelete ? `<button class="delete-btn" data-activity="${name}" data-email="${email}">❌</button>` : ''}</li>`;
                    }
                  )
                  .join("")}
              </ul>
            </div>`
            : `<p><em>No participants yet</em></p>`;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-container">
            ${participantsHTML}
          </div>
        `;

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });

      // Add event listeners to delete buttons
      document.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", handleUnregister);
      });
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle unregister functionality
  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser) {
      messageDiv.textContent = "Please log in first.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      return;
    }

    const email = currentUser.email;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
