// === BAĞIMLILIKLAR VE VERİ BAŞLATMA ===
function simpleHash(str) {
    let hash = 0;
    if (str.length === 0) return hash.toString();
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; 
    }
    return hash.toString(16);
}

// LocalStorage'dan verileri çek
let users = JSON.parse(localStorage.getItem("users")) || [];
let messages = JSON.parse(localStorage.getItem("messages")) || [];
const allowedAdmins = ["efe", "sedat", "enes", "feed", "hzefe"];
let currentUserIndex = null;
let activeTimer = null;
let avatarTempDataUrl = null;
const categories = { Bakım: "#ff4444", Etkinlik: "#ffaa00", Genel: "#3399ff" };

// Kurucu kullanıcının varlığını kontrol et ve şifresini hash'le
(function ensureHzefe() {
    if (!users.some(u => u.username === "efe")) {
        users.unshift({
            username: "efe",
            password: simpleHash("efe444"), 
            name: "Efe",
            surname: "Kurucu",
            title: "Kurucu",
            loginTime: new Date().toISOString()
        });
        localStorage.setItem("users", JSON.stringify(users));
    }
})();

// === GENEL UI VE NAVİGASYON ===

function showSection(event, id) {
    if (event) event.preventDefault(); 
    
    document.querySelectorAll("section").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");

    if (id === "profilePage" && currentUserIndex !== null) {
        openProfileEdit();
    }
}

function showRegister() { showSection(null, "registerPage"); }
function showLogin() { showSection(null, "loginPage"); }

// === KULLANICI YÖNETİMİ ===

function register() {
    const username = document.getElementById("regUsername").value.trim();
    const password = document.getElementById("regPassword").value;
    const name = document.getElementById("regName").value.trim();
    const surname = document.getElementById("regSurname").value.trim();

    if (users.find(u => u.username === username)) { alert("Bu kullanıcı adı alınmış!"); return; }
    if (!username || !password || !name) { alert("Tüm alanları doldurun!"); return; }

    users.push({
        username,
        password: simpleHash(password), 
        name,
        surname,
        title: "Üye",
        loginTime: new Date().toISOString()
    });
    localStorage.setItem("users", JSON.stringify(users));
    alert("Kayıt başarılı!");
    showLogin();
}

function login() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const hashed_password = simpleHash(password); 

    const userIndex = users.findIndex(u => u.username === username && u.password === hashed_password);

    if (userIndex === -1) { alert("Yanlış kullanıcı adı veya şifre!"); return; }
    
    currentUserIndex = userIndex;
    showSection(null, "about");
    showUserProfile(users[currentUserIndex]);
    
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
}

function showUserProfile(user) {
    document.getElementById("profileUsername").textContent = user.username;
    document.getElementById("profileName").textContent = user.name;
    document.getElementById("profileSurname").textContent = user.surname || "-";
    document.getElementById("profileTitle").textContent = user.title;

    const defaultAvatar = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><rect fill='%23222' width='100%' height='100%'/><text x='50%' y='50%' fill='%23fff' font-size='30' text-anchor='middle' dominant-baseline='middle'>U</text></svg>";
    document.getElementById("profileAvatarImg").src = user.avatar || defaultAvatar;

    if (activeTimer) clearInterval(activeTimer);
    let secondsElapsed = Math.floor((new Date() - new Date(user.loginTime)) / 1000);

    activeTimer = setInterval(() => {
        secondsElapsed++; 
        const days = Math.floor(secondsElapsed / 86400); 
        const h = Math.floor((secondsElapsed % 86400) / 3600);
        const m = Math.floor((secondsElapsed % 3600) / 60);
        const s = secondsElapsed % 60;
        document.getElementById("profileTime").textContent = `${days}g ${h}s ${m}dk ${s}sn`;
    }, 1000);

    document.getElementById("adminPanel").classList.toggle("hidden", !allowedAdmins.includes(user.username.toLowerCase()));
    
    updateUserDropdown();
    renderAvatar(); 
    setupUsersList(); 
}

function logout() {
    currentUserIndex = null;
    clearInterval(activeTimer);
    showSection(null, "loginPage");
    renderAvatar(); 
}

// === PROFİL DÜZENLEME ===

function openProfileEdit() {
    if (currentUserIndex === null) return;
    const user = users[currentUserIndex];
    document.getElementById("editUsername").value = user.username;
    document.getElementById("editName").value = user.name || "";
    document.getElementById("editSurname").value = user.surname || "";
    document.getElementById("editPassword").value = "";
    document.getElementById("editMessage").textContent = "";
}

function saveProfileChanges() {
    if (currentUserIndex === null) return;

    const newUsername = document.getElementById("editUsername").value.trim();
    const newName = document.getElementById("editName").value.trim();
    const newSurname = document.getElementById("editSurname").value.trim();
    const newPassword = document.getElementById("editPassword").value;
    const messageEl = document.getElementById("editMessage");

    if (!newUsername || !newName) {
        messageEl.textContent = "Kullanıcı adı ve isim boş olamaz!";
        return;
    }

    const usernameExists = users.some((u, i) => u.username === newUsername && i !== currentUserIndex);
    if (usernameExists) {
        messageEl.textContent = "Bu kullanıcı adı zaten alınmış!";
        return;
    }

    users[currentUserIndex].username = newUsername;
    users[currentUserIndex].name = newName;
    users[currentUserIndex].surname = newSurname;
    if (newPassword) users[currentUserIndex].password = simpleHash(newPassword); 

    localStorage.setItem("users", JSON.stringify(users));
    messageEl.textContent = "Profil başarıyla güncellendi!";
    showUserProfile(users[currentUserIndex]);
}
document.getElementById("saveProfileBtn").onclick = saveProfileChanges;


// === AVATAR YÖNETİMİ ===

function renderAvatar() {
    const c = document.getElementById("avatarContainer");
    const h = document.getElementById("headerAvatarImg");
    const d = document.getElementById("dropdownAvatarImg");

    if (currentUserIndex === null) { 
        c.classList.add("hidden"); 
        return; 
    }
    
    const user = users[currentUserIndex];
    const defaultHeaderSrc = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><rect fill='%23222' width='100%' height='100%'/><text x='50%' y='50%' fill='%23fff' font-size='16' text-anchor='middle' dominant-baseline='middle'>U</text></svg>";
    const src = user.avatar || defaultHeaderSrc;
    
    h.src = d.src = src;
    c.classList.remove("hidden"); 
    
    c.onclick = (e) => { 
        e.stopPropagation(); 
        document.getElementById("avatarDropdown").classList.toggle("hidden"); 
    };
    document.onclick = () => { 
        document.getElementById("avatarDropdown").classList.add("hidden"); 
    };
}

document.getElementById("avatarFile").onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { 
        avatarTempDataUrl = ev.target.result; 
        document.getElementById("profileAvatarImg").src = avatarTempDataUrl; 
    };
    reader.readAsDataURL(file);
};

document.getElementById("saveAvatarBtn").onclick = () => {
    if (!currentUserIndex || !avatarTempDataUrl) return alert("Önce bir fotoğraf seçin!");
    users[currentUserIndex].avatar = avatarTempDataUrl;
    localStorage.setItem("users", JSON.stringify(users));
    avatarTempDataUrl = null;
    alert("Avatar kaydedildi!");
    showUserProfile(users[currentUserIndex]);
};

document.getElementById("removeAvatarBtn").onclick = () => {
    if (!currentUserIndex) return;
    delete users[currentUserIndex].avatar;
    localStorage.setItem("users", JSON.stringify(users));
    alert("Avatar kaldırıldı!");
    showUserProfile(users[currentUserIndex]);
};

function openProfileFromAvatar() {
    if (currentUserIndex !== null) showSection(null, "profilePage");
}

// === ADMİN İŞLEMLERİ ===

function updateUserDropdown() {
    const s = document.getElementById("selectUser");
    if(!s) return; 
    s.innerHTML = "";
    users.forEach((u, i) => { 
        const o = document.createElement("option"); 
        o.value = i; 
        o.textContent = `${u.username} (${u.title})`; 
        s.appendChild(o); 
    });
}

document.getElementById("updateTitleBtn").onclick = () => {
    const idx = document.getElementById("selectUser").value;
    const title = document.getElementById("newTitle").value.trim();
    if (!title) return alert("Yeni ünvan boş olamaz!");
    
    users[idx].title = title;
    localStorage.setItem("users", JSON.stringify(users));
    document.getElementById("newTitle").value = "";
    alert("Ünvan güncellendi!");
    updateUserDropdown();
    if (parseInt(idx) === currentUserIndex) {
        showUserProfile(users[currentUserIndex]);
    }
};

function setupUsersList() {
    const btn = document.getElementById("showAllUsers");
    const list = document.getElementById("allUsersList");
    if (!btn || !list) return;

    btn.onclick = () => {
        if (users.length === 0) {
            list.innerHTML = "<p>Hiç kullanıcı yok.</p>";
        } else {
            list.innerHTML = "<h4 style='color:var(--primary-color);'>Kayıtlı Kullanıcılar:</h4><ul style='list-style:none; padding:0;'>" +
                users.map(u => `
                    <li style='background:#222; margin:8px 0; padding:12px; border-radius:8px; border-left:4px solid var(--primary-color);'>
                        <strong>${u.username}</strong> (${u.name || 'İsim yok'} ${u.surname || ''})<br>
                        <small style='color:var(--text-color-light);'>Ünvan: ${u.title} | Kayıt: ${new Date(u.loginTime).toLocaleString('tr-TR')}</small>
                    </li>
                `).join('') + "</ul>";
        }
        list.classList.toggle("hidden-users-list");
    };
}
document.getElementById("adminPanel").addEventListener('DOMSubtreeModified', (e) => {
    if (e.target.id === 'adminPanel' && !e.target.classList.contains('hidden')) {
        setupUsersList();
    }
}, true);


// === DUYURU SİSTEMİ ===

function showAnnouncementForm() { document.getElementById("announcementForm").classList.toggle("hidden"); }

function addAnnouncement() {
    const name = document.getElementById("adminName").value.trim();
    const text = document.getElementById("announcementText").value.trim();
    const cat = document.getElementById("announcementCategory").value;
    
    if (!allowedAdmins.includes(name.toLowerCase())) return alert("Bu isimle sadece adminler duyuru yapabilir!");
    if (!text) return alert("Duyuru metni boş olamaz!");
    
    const a = JSON.parse(localStorage.getItem("announcements")) || [];
    
    a.unshift({
        id: Date.now(), 
        name,
        text,
        category: cat,
        time: new Date().toLocaleString()
    });
    
    localStorage.setItem("announcements", JSON.stringify(a));
    document.getElementById("adminName").value = "";
    document.getElementById("announcementText").value = "";
    document.getElementById("announcementForm").classList.add("hidden");
    filterAnnouncements();
}

document.getElementById("addAnnBtn").onclick = addAnnouncement;

function deleteAnnouncement(announcementId) { 
    let a = JSON.parse(localStorage.getItem("announcements")) || [];
    a = a.filter(x => x.id !== announcementId); 
    localStorage.setItem("announcements", JSON.stringify(a));
    filterAnnouncements();
}

function filterAnnouncements() {
    const cat = document.getElementById("filterCategory").value;
    const search = document.getElementById("searchAnnouncement").value.toLowerCase();
    const a = JSON.parse(localStorage.getItem("announcements")) || [];
    const list = document.getElementById("announcementList");
    list.innerHTML = "";

    a.filter(x => (cat === "Hepsi" || x.category === cat) && (x.text.toLowerCase().includes(search) || x.name.toLowerCase().includes(search)))
       .forEach((x) => {
           const d = document.createElement("div");
           d.className = "announcement";
           d.style.borderLeftColor = categories[x.category] || "#fff";

           const content = document.createElement("div");
           content.innerHTML = `<strong>${x.name}</strong> (${x.category})<br>${x.text}<br><small style="color:var(--text-color-light)">${x.time}</small>`;
           d.appendChild(content);

           if (currentUserIndex !== null && allowedAdmins.includes(users[currentUserIndex].username.toLowerCase())) {
               const del = document.createElement("button"); 
               del.textContent = "Sil"; 
               del.onclick = () => deleteAnnouncement(x.id); 
               d.appendChild(del);

               const edit = document.createElement("button"); 
               edit.textContent = "Düzenle"; 
               edit.onclick = () => { 
                   const t = prompt("Duyuruyu düzenle:", x.text); 
                   if (t) { 
                       const tempAnnouncements = JSON.parse(localStorage.getItem("announcements")) || [];
                       const annIndex = tempAnnouncements.findIndex(ann => ann.id === x.id);
                       if(annIndex !== -1) {
                           tempAnnouncements[annIndex].text = t;
                           localStorage.setItem("announcements", JSON.stringify(tempAnnouncements)); 
                           filterAnnouncements(); 
                       }
                   }
               };
               d.appendChild(edit);
           }
           list.appendChild(d);
       });
}

document.getElementById("searchAnnouncement").oninput = filterAnnouncements;
document.getElementById("filterCategory").onchange = filterAnnouncements;


// === CHAT SİSTEMİ ===

const messagesDiv = document.getElementById("messages");
const chatBox = document.getElementById("chatBox");

// CHAT AÇMA/KAPAMA FONKSİYONU
function toggleChat() {
    chatBox.classList.toggle("hidden");
    if (!chatBox.classList.contains("hidden")) {
        messagesDiv.scrollTop = messagesDiv.scrollHeight; // Açılınca en alta kaydır
    }
}

function loadMessages() {
    messagesDiv.innerHTML = "";
    messages.forEach(msg => addMessageToDOM(msg.user, msg.text, false));
}

function addMessageToDOM(user, text, scroll = true) {
    const div = document.createElement("div");
    div.innerHTML = `<strong style="cursor:pointer;" onclick="showProfileByName('${user}')">${user}:</strong> ${text}`;
    messagesDiv.appendChild(div);
    
    // Mesaj geldiğinde sadece görünürse kaydır
    if (scroll && !chatBox.classList.contains("hidden")) { 
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }
}

function addMessage(user, text) {
    messages.push({ user, text, time: new Date().toISOString() });
    localStorage.setItem("messages", JSON.stringify(messages));
    
    addMessageToDOM(user, text);
}

document.getElementById("sendBtn").onclick = () => {
    if (currentUserIndex === null) return alert("Giriş yapmadan mesaj gönderemezsiniz!");
    const t = document.getElementById("chatInput").value.trim();
    if (!t) return;
    
    addMessage(users[currentUserIndex].username, t);
    document.getElementById("chatInput").value = "";
};

document.getElementById("chatInput").addEventListener("keypress", e => { 
    if (e.key === "Enter") document.getElementById("sendBtn").click(); 
});

function showProfileByName(u) {
    const i = users.findIndex(x => x.username === u);
    if (i !== -1) { 
        currentUserIndex = i; 
        showSection(null, "profilePage"); 
        showUserProfile(users[i]); 
    }
}


// === UYGULAMA BAŞLANGICI ===

window.onload = () => {
    loadMessages(); 
    filterAnnouncements(); 
    renderAvatar(); 
    
    // Sohbet açma/kapama butonuna dinleyici ekle
    document.getElementById("chatToggleButton").onclick = toggleChat;
    
    showSection(null, "loginPage"); 
};

document.getElementById("loginBtn").onclick = login;
document.getElementById("registerBtn").onclick = register;