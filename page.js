
    ents
    const postBtn = document.getElementById("postBtn");
    const postText = document.getElementById("postText");
    const posts = document.getElementById("posts");
    const usernameDisplay = document.getElementById("usernameDisplay");
    const profileIcon = document.getElementById("profileIcon");
    const logoutBtn = document.getElementById("logoutBtn");
    const imageUpload = document.getElementById("imageUpload");
    const imagePreview = document.getElementById("imagePreview");
    const imageModal = document.getElementById("imageModal");
    const modalImage = document.getElementById("modalImage");
    const closeModal = document.querySelectorAll(".close-modal");
    const searchInput = document.getElementById("searchInput");
    const searchResults = document.getElementById("searchResults");
    const friendRequests = document.getElementById("friend-requests");
    const friendsList = document.getElementById("friends-list");
    const notificationsLink = document.getElementById("notificationsLink");
    const notificationsModal = document.getElementById("notificationsModal");
    const notificationsList = document.getElementById("notificationsList");
    const notificationCount = document.getElementById("notificationCount");
    const mobileNotifications = document.getElementById("mobileNotifications");
    const sidebarToggle = document.getElementById("sidebarToggle");
    const sidebar = document.getElementById("sidebar");
    const rightbar = document.getElementById("rightbar");
    const mobileFriendsList = document.getElementById("mobileFriendsList");

    // New elements for notifications and profile
    const friendRequestToast = document.getElementById("friendRequestToast");
    const toastAvatar = document.getElementById("toastAvatar");
    const toastMessage = document.getElementById("toastMessage");
    const toastAccept = document.getElementById("toastAccept");
    const toastReject = document.getElementById("toastReject");
    const profileModal = document.getElementById("profileModal");
    const profileAvatar = document.getElementById("profileAvatar");
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const startChatBtn = document.getElementById("startChatBtn");
    const closeProfileBtn = document.getElementById("closeProfileBtn");
    const closeProfile = document.getElementById("closeProfile");

    // Profile dropdown toggle
    const profileMenu = document.querySelector(".profile-menu");
    const profileTrigger = document.querySelector(".profile-trigger");
    let selectedImage = null;
    let currentUser = null;
    let allUsers = [];
    let currentRequestId = null;
    let currentProfileUserId = null;

    profileTrigger.addEventListener("click", () => {
      profileMenu.classList.toggle("active");
    });

    // Close dropdown if click outside
    document.addEventListener("click", (e) => {
      if (!profileMenu.contains(e.target)) {
        profileMenu.classList.remove("active");
      }
    });

    // Mobile sidebar toggle
    sidebarToggle.addEventListener("click", () => {
      sidebar.classList.toggle("active");
      rightbar.classList.remove("active");
    });

    // Mobile notifications
    mobileNotifications.addEventListener("click", (e) => {
      e.preventDefault();
      notificationsModal.style.display = "flex";
    });

    // Check authentication state
    auth.onAuthStateChanged(user => {
      if (user) {
        // User is signed in
        console.log("User logged in:", user);
        currentUser = user;
        const displayName = user.displayName || user.email;
        usernameDisplay.textContent = displayName;
        profileIcon.textContent = displayName.charAt(0).toUpperCase();
        loadPosts();
        loadFrie// Firebase configuration
    const firebaseConfig = {
      apiKey: "AIzaSyAfd6rh0eArYPFrdX3DpQKFHfqpFhuXsy8",
      authDomain: "ict-101-de297.firebaseapp.com",
      projectId: "ict-101-de297",
      storageBucket: "ict-101-de297.appspot.com",
      messagingSenderId: "302732827933",
      appId: "1:302732827933:web:20d78d56e47658cd6f15f4",
      measurementId: "G-33VFVPDCMZ"
    };

    // Initialize Firebase
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const db = firebase.firestore();
    const storage = firebase.storage();

    // DOM Elemnds();
        loadFriendRequests();
        loadNotifications();
        loadAllUsers();
        listenForFriendRequests();
        loadMobileFriends();
      } else {
        // User is signed out
        console.log("User not logged in");
        // Redirect to login page if not authenticated
        window.location.href = "login.html";
      }
    });

    // Logout functionality
    logoutBtn.addEventListener("click", () => {
      auth.signOut().then(() => {
        console.log("User signed out");
        window.location.href = "login.html";
      }).catch(error => {
        console.error("Sign out error:", error);
      });
    });

    // Image upload handling
    imageUpload.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) {
        selectedImage = file;
        const reader = new FileReader();
        reader.onload = (e) => {
          imagePreview.innerHTML = `
            <div style="position: relative; display: inline-block;">
              <img src="${e.target.result}" style="max-width: 200px; max-height: 200px; border-radius: 8px;">
              <button onclick="removeImage()" style="position: absolute; top: 5px; right: 5px; background: rgba(0,0,0,0.5); color: white; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer;">×</button>
            </div>
          `;
        };
        reader.readAsDataURL(file);
      }
    });

    // Remove selected image
    window.removeImage = function() {
      selectedImage = null;
      imagePreview.innerHTML = "";
      imageUpload.value = "";
    };

    // Open image modal
    window.openImageModal = function(src) {
      modalImage.src = src;
      imageModal.style.display = "flex";
    };

    // Close modals
    closeModal.forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll('.modal').forEach(modal => {
          modal.style.display = "none";
        });
      });
    });

    // Close profile modal
    closeProfileBtn.addEventListener("click", () => {
      profileModal.style.display = "none";
    });

    closeProfile.addEventListener("click", () => {
      profileModal.style.display = "none";
    });

    // Close modal if clicked outside
    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          modal.style.display = "none";
        }
      });
    });

    // Notifications link
    notificationsLink.addEventListener("click", (e) => {
      e.preventDefault();
      notificationsModal.style.display = "flex";
    });

    // Search functionality
    searchInput.addEventListener("input", (e) => {
      const searchTerm = e.target.value.toLowerCase();
      if (searchTerm.length > 1) {
        const results = allUsers.filter(user =>
          user.email.toLowerCase().includes(searchTerm) ||
          (user.displayName && user.displayName.toLowerCase().includes(searchTerm))
        );

        displaySearchResults(results);
      } else {
        searchResults.style.display = "none";
      }
    });

    // Display search results
    function displaySearchResults(results) {
      if (results.length === 0) {
        searchResults.innerHTML = '<div class="search-result-item">No users found</div>';
        searchResults.style.display = "flex";
        return;
      }

      searchResults.innerHTML = '';
      results.forEach(user => {
        if (user.uid === currentUser.uid) return; // Skip current user

        const resultItem = document.createElement('div');
        resultItem.classList.add('search-result-item');
        resultItem.innerHTML = `
          <div class="search-result-info">
            <div class="comment-avatar">${user.email.charAt(0).toUpperCase()}</div>
            <div>${user.displayName || user.email}</div>
          </div>
          <div class="search-result-actions">
            <button class="friend-btn" onclick="sendFriendRequest('${user.uid}')"><i class="fas fa-user-plus"></i></button>
          </div>
        `;
        searchResults.appendChild(resultItem);
      });

      searchResults.style.display = "flex";
    }

    // Send friend request
    window.sendFriendRequest = function(recipientId) {
      db.collection("friendRequests").add({
        from: currentUser.uid,
        to: recipientId,
        status: "pending",
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      })
      .then(() => {
        console.log("Friend request sent");
        searchResults.style.display = "none";
        searchInput.value = "";

        // Create notification for recipient
        createNotification(
          recipientId,
          `${currentUser.displayName || currentUser.email} sent you a friend request`
        );
      })
      .catch(error => {
        console.error("Error sending friend request:", error);
      });
    };

    // Listen for friend requests in real-time
    function listenForFriendRequests() {
      db.collection("friendRequests")
        .where("to", "==", currentUser.uid)
        .where("status", "==", "pending")
        .onSnapshot(snapshot => {
          snapshot.docChanges().forEach(change => {
            if (change.type === "added") {
              const request = change.doc.data();
              const requestId = change.doc.id;

              // Get sender info
              db.collection("users").doc(request.from).get()
                .then(userDoc => {
                  if (userDoc.exists) {
                    const user = userDoc.data();

                    // Show notification toast
                    showFriendRequestNotification(user, requestId);
                  }
                });
            }
          });
        });
    }

    // Show friend request notification
    function showFriendRequestNotification(user, requestId) {
      const userName = user.displayName || user.email;
      const userInitial = userName.charAt(0).toUpperCase();

      toastAvatar.textContent = userInitial;
      toastMessage.textContent = `${userName} sent you a friend request`;
      currentRequestId = requestId;

      // Show the toast
      friendRequestToast.classList.add('show');

      // Set up event listeners for accept/reject buttons
      toastAccept.onclick = () => {
        respondToFriendRequest(requestId, 'accepted');
        friendRequestToast.classList.remove('show');
      };

      toastReject.onclick = () => {
        respondToFriendRequest(requestId, 'rejected');
        friendRequestToast.classList.remove('show');
      };

      // Auto-hide after 10 seconds
      setTimeout(() => {
        friendRequestToast.classList.remove('show');
      }, 10000);
    }

    // Load friend requests
    function loadFriendRequests() {
      db.collection("friendRequests")
        .where("to", "==", currentUser.uid)
        .where("status", "==", "pending")
        .onSnapshot(snapshot => {
          if (snapshot.empty) {
            friendRequests.innerHTML = "<p class='placeholder'>No pending requests</p>";
            return;
          }

          friendRequests.innerHTML = "";
          snapshot.forEach(doc => {
            const request = doc.data();
            const requestId = doc.id;

            // Get sender info
            db.collection("users").doc(request.from).get()
              .then(userDoc => {
                if (userDoc.exists) {
                  const user = userDoc.data();
                  const requestElement = document.createElement('div');
                  requestElement.classList.add('friend');
                  requestElement.innerHTML = `
                    <div class="friend-info">
                      <div class="comment-avatar">${user.email.charAt(0).toUpperCase()}</div>
                      <div>${user.displayName || user.email}</div>
                    </div>
                    <div class="friend-actions">
                      <button class="friend-btn accept" onclick="respondToFriendRequest('${requestId}', 'accepted')"><i class="fas fa-check"></i></button>
                      <button class="friend-btn reject" onclick="respondToFriendRequest('${requestId}', 'rejected')"><i class="fas fa-times"></i></button>
                    </div>
                  `;
                  friendRequests.appendChild(requestElement);
                }
              });
          });
        });
    }
    window.respondToFriendRequest = function(requestId, response) {
      db.collection("friendRequests").doc(requestId).get()
        .then(doc => {
          if (!doc.exists) return;
          const request = doc.data();

          if (response === "accepted") {
            // Add to current user's friends
            db.collection("users").doc(currentUser.uid).update({
              friends: firebase.firestore.FieldValue.arrayUnion(request.from)
            });

            // Add to sender's friends
            db.collection("users").doc(request.from).update({
              friends: firebase.firestore.FieldValue.arrayUnion(currentUser.uid)
            });

            // Create notification for sender
            createNotification(
              request.from,
              `${currentUser.displayName || currentUser.email} accepted your friend request!`
            );
          } else if (response === "rejected") {
            // Optional: create reject notification
            createNotification(
              request.from,
              `${currentUser.displayName || currentUser.email} rejected your friend request.`
            );
          }

          // Delete request so it won't reappear on refresh
          db.collection("friendRequests").doc(requestId).delete();
        })
        .catch(error => {
          console.error("Error responding to friend request:", error);
        });
    };

    // Load friends
    function loadFriends() {
      db.collection("users").doc(currentUser.uid).onSnapshot(doc => {
        if (doc.exists) {
          const userData = doc.data();
          const friends = userData.friends || [];

          if (friends.length === 0) {
            friendsList.innerHTML = "<p class='placeholder'>No friends yet</p>";
            return;
          }

          friendsList.innerHTML = "";
          friends.forEach(friendId => {
            db.collection("users").doc(friendId).get()
              .then(friendDoc => {
                if (friendDoc.exists) {
                  const friend = friendDoc.data();
                  const friendName = friend.displayName || friend.email;
                  const friendInitial = friendName.charAt(0).toUpperCase();

                  const friendElement = document.createElement('div');
                  friendElement.classList.add('friend');
                  friendElement.innerHTML = `
                    <div class="friend-info" onclick="viewUserProfile('${friendId}')" style="cursor: pointer;">
                      <div class="comment-avatar">${friendInitial}</div>
                      <div>${friendName}</div>
                    </div>
                    <div class="friend-actions">
                      <button class="friend-btn chat" onclick="startChat('${friendId}')">
                        <i class="fas fa-comment"></i>
                      </button>
                    </div>
                  `;
                  friendsList.appendChild(friendElement);
                }
              });
          });
        }
      });
    }

    // Load mobile friends list
    function loadMobileFriends() {
      db.collection("users").doc(currentUser.uid).onSnapshot(doc => {
        if (doc.exists) {
          const userData = doc.data();
          const friends = userData.friends || [];

          if (friends.length === 0) {
            mobileFriendsList.innerHTML = "<p class='placeholder'>No friends yet</p>";
            return;
          }

          mobileFriendsList.innerHTML = "";
          friends.forEach(friendId => {
            db.collection("users").doc(friendId).get()
              .then(friendDoc => {
                if (friendDoc.exists) {
                  const friend = friendDoc.data();
                  const friendName = friend.displayName || friend.email;
                  const friendInitial = friendName.charAt(0).toUpperCase();

                  const friendElement = document.createElement('div');
                  friendElement.classList.add('mobile-friend-item');
                  friendElement.innerHTML = `
                    <div class="mobile-friend-avatar" onclick="startChat('${friendId}')">
                      ${friendInitial}
                    </div>
                    <div class="mobile-friend-name">${friendName}</div>
                  `;
                  mobileFriendsList.appendChild(friendElement);
                }
              });
          });
        }
      });
    }

    // View user profile
    window.viewUserProfile = function(userId) {
      db.collection("users").doc(userId).get()
        .then(userDoc => {
          if (userDoc.exists) {
            const user = userDoc.data();
            const userName = user.displayName || user.email;
            const userInitial = userName.charAt(0).toUpperCase();

            profileAvatar.textContent = userInitial;
            profileName.textContent = userName;
            profileEmail.textContent = user.email;
            currentProfileUserId = userId;

            // Show the profile modal
            profileModal.style.display = "flex";
          }
        });
    };

    // Start chat with user
    window.startChat = function(userId) {
      // Redirect to chat page with this user
      window.location.href = `chat.html?userId=${userId}`;
    };

    // Set up event listener for start chat button
    startChatBtn.addEventListener("click", () => {
      if (currentProfileUserId) {
        startChat(currentProfileUserId);
      }
    });

    // Load notifications
    function loadNotifications() {
      db.collection("notifications")
        .where("userId", "==", currentUser.uid)
        .orderBy("timestamp", "desc")
        .limit(10)
        .onSnapshot(snapshot => {
          if (snapshot.empty) {
            notificationsList.innerHTML = "<p class='placeholder'>No notifications</p>";
            notificationCount.textContent = "0";
            return;
          }

          notificationsList.innerHTML = "";
          let unreadCount = 0;

          snapshot.forEach(doc => {
            const notification = doc.data();
            const notificationElement = document.createElement('div');
            notificationElement.classList.add('notification');

            if (!notification.read) {
              notificationElement.classList.add('unread');
              unreadCount++;
            }

            notificationElement.innerHTML = `
              <div class="notification-content">${notification.message}</div>
              <div class="notification-time">${formatTime(notification.timestamp?.toDate())}</div>
            `;

            notificationsList.appendChild(notificationElement);

            // Mark as read when clicked
            notificationElement.addEventListener('click', () => {
              db.collection("notifications").doc(doc.id).update({
                read: true
              });
            });
          });

          notificationCount.textContent = unreadCount > 0 ? unreadCount : "";
        });
    }

    // Create notification
    function createNotification(userId, message) {
      db.collection("notifications").add({
        userId: userId,
        message: message,
        read: false,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    // Load all users for search
    function loadAllUsers() {
      db.collection("users").get()
        .then(snapshot => {
          allUsers = [];
          snapshot.forEach(doc => {
            const user = doc.data();
            user.uid = doc.id;
            allUsers.push(user);
          });
        });
    }

    // Create a new post
    postBtn.addEventListener("click", () => {
      const text = postText.value.trim();
      if (!text && !selectedImage) return;

      let postData = {
        text: text,
        userId: currentUser.uid,
        userName: currentUser.displayName || currentUser.email,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        likes: [],
        comments: []
      };

      if (selectedImage) {
        // Upload image first
        const uploadTask = storage.ref(`images/${selectedImage.name}`).put(selectedImage);

        uploadTask.on('state_changed',
          (snapshot) => {
            // Progress monitoring (optional)
          },
          (error) => {
            console.error("Upload error:", error);
          },
          () => {
            // Upload completed successfully
            uploadTask.snapshot.ref.getDownloadURL().then(downloadURL => {
              postData.imageUrl = downloadURL;
              savePost(postData);
            });
          }
        );
      } else {
        savePost(postData);
      }
    });

    // Save post to Firestore
    function savePost(postData) {
      db.collection("posts").add(postData)
        .then(() => {
          console.log("Post created successfully");
          postText.value = "";
          removeImage();
        })
        .catch(error => {
          console.error("Error creating post:", error);
        });
    }

    // Load posts from Firestore
    function loadPosts() {
      db.collection("posts")
        .orderBy("timestamp", "desc")
        .onSnapshot(snapshot => {
          posts.innerHTML = "";

          if (snapshot.empty) {
            posts.innerHTML = "<p class='placeholder'>No posts yet. Be the first to post!</p>";
            return;
          }

          snapshot.forEach(doc => {
            const post = doc.data();
            const postId = doc.id;
            displayPost(post, postId);
          });
        });
    }

    // Display a post
    function displayPost(post, postId) {
      const postElement = document.createElement('div');
      postElement.classList.add('post');

      const userInitial = post.userName.charAt(0).toUpperCase();
      const isLiked = post.likes && post.likes.includes(currentUser.uid);

      // Format the timestamp
      const postTime = post.timestamp ? formatTime(post.timestamp.toDate()) : "Just now";

      // Check if current user is the post author
      const isAuthor = post.userId === currentUser.uid;

      // Generate comments HTML
      let commentsHTML = '<p class="placeholder">No comments yet</p>';
      if (post.comments && post.comments.length > 0) {
        commentsHTML = post.comments.map(comment => `
          <div class="comment">
            <div class="comment-avatar">${comment.userName.charAt(0).toUpperCase()}</div>
            <div class="comment-content">
              <div class="comment-user">${comment.userName}</div>
              <div class="comment-text">${comment.text}</div>
            </div>
          </div>
        `).join('');
      }

      postElement.innerHTML = `
        <div class="post-header">
          <div class="comment-avatar">${userInitial}</div>
          <div class="post-user">${post.userName}</div>
          <div class="post-time">${postTime}</div>
          ${isAuthor ? `<button class="delete-post" onclick="deletePost('${postId}')"><i class="fas fa-trash"></i></button>` : ''}
        </div>
        <div class="post-content">
          <p>${post.text}</p>
          ${post.imageUrl ? `<img src="${post.imageUrl}" class="post-image" onclick="openImageModal('${post.imageUrl}')">` : ''}
        </div>
        <div class="post-actions">
          <button class="action-btn ${isLiked ? 'liked' : ''}" onclick="likePost('${postId}', ${isLiked})">
            <i class="fas fa-heart"></i> <span>${post.likes ? post.likes.length : 0}</span>
          </button>
          <button class="action-btn" onclick="focusCommentInput('${postId}')">
            <i class="fas fa-comment"></i> <span>${post.comments ? post.comments.length : 0}</span>
          </button>
        </div>
        <div class="comments-section">
          <div class="comments-list" id="comments-${postId}">
            ${commentsHTML}
          </div>
          <div class="comment-input">
            <input type="text" id="comment-input-${postId}" placeholder="Write a comment...">
            <button onclick="addComment('${postId}')">Post</button>
          </div>
        </div>
      `;

      posts.appendChild(postElement);
    }

    // Delete post
    window.deletePost = function(postId) {
      if (confirm("Are you sure you want to delete this post?")) {
        db.collection("posts").doc(postId).delete()
          .then(() => {
            console.log("Post deleted successfully");
          })
          .catch(error => {
            console.error("Error deleting post:", error);
          });
      }
    };

    // Like a post
    window.likePost = function(postId, isLiked) {
      if (isLiked) {
        // Unlike the post
        db.collection("posts").doc(postId).update({
          likes: firebase.firestore.FieldValue.arrayRemove(currentUser.uid)
        });
      } else {
        // Like the post
        db.collection("posts").doc(postId).update({
          likes: firebase.firestore.FieldValue.arrayUnion(currentUser.uid)
        });

        // Create notification for post owner
        db.collection("posts").doc(postId).get()
          .then(doc => {
            const post = doc.data();
            if (post.userId !== currentUser.uid) {
              createNotification(
                post.userId,
                `${currentUser.displayName || currentUser.email} liked your post`
              );
            }
          });
      }
    };

    // Focus comment input
    window.focusCommentInput = function(postId) {
      const commentInput = document.getElementById(`comment-input-${postId}`);
      if (commentInput) {
        commentInput.focus();
      }
    };

    // Add a comment - FIXED VERSION
    window.addComment = function(postId) {
      const commentInput = document.getElementById(`comment-input-${postId}`);
      const commentText = commentInput.value.trim();

      if (!commentText) {
        alert("Please enter a comment");
        return;
      }

      const comment = {
        userId: currentUser.uid,
        userName: currentUser.displayName || currentUser.email,
        text: commentText,
        timestamp: Date.now() // client time only
      };
      // Get the current post first
      db.collection("posts").doc(postId).get()
        .then(doc => {
          if (doc.exists) {
            const post = doc.data();
            const currentComments = post.comments || [];

            // Add the new comment to the array
            currentComments.push(comment);

            // Update the post with the new comments array
            return db.collection("posts").doc(postId).update({
              comments: currentComments
            });
          } else {
            throw new Error("Post not found");
          }
        })
        .then(() => {
          console.log("Comment added successfully");
          commentInput.value = "";

          // Create notification for post owner
          db.collection("posts").doc(postId).get()
            .then(doc => {
              const post = doc.data();
              if (post.userId !== currentUser.uid) {
                createNotification(
                  post.userId,
                  `${currentUser.displayName || currentUser.email} commented on your post`
                );
              }
            });
        })
        .catch(error => {
          console.error("Error adding comment:", error);
          alert("Error adding comment: " + error.message);
        });
    };

    // Format time function
    function formatTime(date) {
      const now = new Date();
      const diff = now - date;

      if (diff < 60000) { // Less than 1 minute
        return "Just now";
      } else if (diff < 3600000) { // Less than 1 hour
        const minutes = Math.floor(diff / 60000);
        return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
      } else if (diff < 86400000) { // Less than 1 day
        const hours = Math.floor(diff / 3600000);
        return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
      } else if (diff < 604800000) { // Less than 1 week
        const days = Math.floor(diff / 86400000);
        return `${days} day${days !== 1 ? 's' : ''} ago`;
      } else {
        return date.toLocaleDateString();
      }
    }

    // Close search results when clicking outside
    document.addEventListener("click", (e) => {
      if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
        searchResults.style.display = "none";
      }
    });
  