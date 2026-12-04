const offers = [
  {
    id: "bus-101",
    type: "Bus",
    name: "Hyderabad to Vijayawada",
    provider: "GreenLine Travels",
    place: "Miyapur Bus Stop",
    latitude: 17.4948,
    longitude: 78.3578,
    startTime: minutesFromNow(25),
    totalSeats: 40,
    emptySeats: 18,
    originalPrice: 800,
    minPrice: 240
  },
  {
    id: "movie-201",
    type: "Movie",
    name: "Salaar",
    provider: "PVR Cinema, Kukatpally",
    place: "PVR Cinema",
    latitude: 17.4849,
    longitude: 78.4136,
    startTime: minutesFromNow(18),
    totalSeats: 120,
    emptySeats: 62,
    originalPrice: 250,
    minPrice: 50
  },
  {
    id: "bus-102",
    type: "Bus",
    name: "Hyderabad to Warangal",
    provider: "Royal Travels",
    place: "JNTU Bus Stop",
    latitude: 17.4933,
    longitude: 78.3905,
    startTime: minutesFromNow(75),
    totalSeats: 45,
    emptySeats: 32,
    originalPrice: 650,
    minPrice: 195
  },
  {
    id: "movie-202",
    type: "Movie",
    name: "Pushpa 2",
    provider: "Asian Cinemas, KPHB",
    place: "Asian Cinemas",
    latitude: 17.4952,
    longitude: 78.3917,
    startTime: minutesFromNow(40),
    totalSeats: 150,
    emptySeats: 105,
    originalPrice: 220,
    minPrice: 44
  }
];

const locationStatus = document.getElementById("locationStatus");
const offersContainer = document.getElementById("offers");
const radiusSelect = document.getElementById("radius");
const typeFilter = document.getElementById("typeFilter");
const findOffersButton = document.getElementById("findOffers");
const enableAlertsButton = document.getElementById("enableAlerts");

const totalOffers = document.getElementById("totalOffers");
const totalEmptySeats = document.getElementById("totalEmptySeats");
const highestDiscount = document.getElementById("highestDiscount");

const seatSection = document.getElementById("seatSection");
const seatTitle = document.getElementById("seatTitle");
const seatInfo = document.getElementById("seatInfo");
const seatMap = document.getElementById("seatMap");
const selectedSeatsText = document.getElementById("selectedSeats");
const totalPriceText = document.getElementById("totalPrice");
const confirmBookingButton = document.getElementById("confirmBooking");

const offerPopup = document.getElementById("offerPopup");
const popupDetails = document.getElementById("popupDetails");
const discountFill = document.getElementById("discountFill");
const closePopupButton = document.getElementById("closePopup");
const maybeLaterButton = document.getElementById("maybeLater");
const bookNowButton = document.getElementById("bookNow");

const successPopup = document.getElementById("successPopup");
const successDetails = document.getElementById("successDetails");
const closeSuccessButton = document.getElementById("closeSuccess");

let userLocation = null;
let selectedOffer = null;
let selectedSeats = [];

document.getElementById("year").textContent = new Date().getFullYear();

function minutesFromNow(minutes) {
  return Date.now() + minutes * 60 * 1000;
}

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRadians = (value) => (value * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getMinutesLeft(offer) {
  return Math.max(0, Math.round((offer.startTime - Date.now()) / 60000));
}

function calculateDiscount(offer) {
  const minutesLeft = getMinutesLeft(offer);
  const emptyPercent = (offer.emptySeats / offer.totalSeats) * 100;

  let discount = 20;

  if (minutesLeft > 60 && minutesLeft <= 180) discount += 10;
  if (minutesLeft > 30 && minutesLeft <= 60) discount += 20;
  if (minutesLeft <= 30) discount += 30;

  if (emptyPercent > 25 && emptyPercent <= 50) discount += 10;
  if (emptyPercent > 50 && emptyPercent <= 75) discount += 20;
  if (emptyPercent > 75) discount += 30;

  return Math.min(80, discount);
}

function getFinalPrice(offer, discount) {
  const discounted = offer.originalPrice * (1 - discount / 100);
  return Math.max(offer.minPrice, Math.round(discounted));
}

function prepareOffers() {
  const radiusKm = Number(radiusSelect.value);
  const selectedType = typeFilter.value;

  return offers
    .filter((offer) => selectedType === "all" || offer.type === selectedType)
    .map((offer) => {
      const distanceKm = getDistanceKm(
        userLocation.latitude,
        userLocation.longitude,
        offer.latitude,
        offer.longitude
      );

      const discount = calculateDiscount(offer);
      const finalPrice = getFinalPrice(offer, discount);
      const minutesLeft = getMinutesLeft(offer);

      return {
        ...offer,
        distanceKm,
        discount,
        finalPrice,
        minutesLeft,
        isEligible:
          distanceKm <= radiusKm &&
          offer.emptySeats > 0 &&
          minutesLeft > 0 &&
          minutesLeft <= 180
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function updateStats(offerList) {
  totalOffers.textContent = offerList.length;
  totalEmptySeats.textContent = offerList.reduce(
    (total, offer) => total + offer.emptySeats,
    0
  );

  const maxDiscount = offerList.reduce(
    (max, offer) => Math.max(max, offer.discount),
    0
  );

  highestDiscount.textContent = maxDiscount + "%";
}

function renderOffers(offerList) {
  offersContainer.innerHTML = "";

  if (offerList.length === 0) {
    offersContainer.innerHTML =
      "<p class='status'>No eligible offers found. Try another radius or filter.</p>";
    return;
  }

  offerList.forEach((offer, index) => {
    const card = document.createElement("article");
    card.className = "offer-card";
    card.style.animationDelay = index * 0.1 + "s";

    card.innerHTML = `
      <span class="badge ${offer.type.toLowerCase()}">
        ${offer.type === "Bus" ? "🚌 Bus" : "🎬 Movie"}
      </span>

      <h3>${offer.name}</h3>

      <div class="offer-info">
        <p>${offer.provider}</p>
        <p>📍 ${offer.distanceKm.toFixed(1)} km away</p>
        <p>🕒 <span class="countdown" data-id="${offer.id}">
          ${offer.minutesLeft} minutes left
        </span></p>
        <p>💺 ${offer.emptySeats} seats empty</p>
      </div>

      <p class="discount">${offer.discount}% LAST-MINUTE DISCOUNT</p>

      <p class="price">
        <span class="old-price">₹${offer.originalPrice}</span>
        ₹${offer.finalPrice}
      </p>

      <button class="button" data-id="${offer.id}">
        ${offer.isEligible ? "Select Seats" : "View Details"}
      </button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      showPopup(offer);
    });

    offersContainer.appendChild(card);
  });

  updateStats(offerList);
}

function showPopup(offer) {
  selectedOffer = offer;

  popupDetails.innerHTML = `
    <strong>${offer.type}:</strong> ${offer.name}<br />
    <strong>${offer.type === "Bus" ? "Boarding point" : "Theatre"}:</strong>
    ${offer.place}<br />
    📍 ${offer.distanceKm.toFixed(1)} km away<br />
    🕒 ${offer.minutesLeft} minutes left<br />
    💺 ${offer.emptySeats} seats empty<br /><br />
    🎟️ <strong>${offer.discount}% discount</strong><br />
    Price: <s>₹${offer.originalPrice}</s>
    <strong>₹${offer.finalPrice}</strong>
  `;

  offerPopup.classList.remove("hidden");

  setTimeout(() => {
    discountFill.style.width = offer.discount + "%";
  }, 100);

  sendBrowserNotification(offer);
}

function closePopup() {
  offerPopup.classList.add("hidden");
  discountFill.style.width = "0";
}

function sendBrowserNotification(offer) {
  if (!("Notification" in window)) return;

  if (Notification.permission === "granted") {
    new Notification("🔥 Last-Minute Offer", {
      body: `${offer.name} — ${offer.discount}% off. ${offer.emptySeats} seats left, ${offer.distanceKm.toFixed(1)} km away.`,
      tag: offer.id
    });
  }
}

function enableNotifications() {
  if (!("Notification" in window)) {
    alert("Your browser does not support notifications.");
    return;
  }

  Notification.requestPermission().then((permission) => {
    if (permission === "granted") {
      alert("Alerts enabled! You will receive last-minute offer notifications.");
    } else {
      alert("Notifications are blocked. Website pop-ups will still work.");
    }
  });
}

function openSeatSelection(offer) {
  selectedOffer = offer;
  selectedSeats = [];

  seatSection.classList.remove("hidden");
  seatSection.scrollIntoView({ behavior: "smooth" });

  seatTitle.textContent = `Select Seats — ${offer.name}`;
  seatInfo.textContent = `${offer.emptySeats} seats available • ₹${offer.finalPrice} per seat after ${offer.discount}% discount`;

  createSeatMap(offer);
  updateSeatSummary();
}

function createSeatMap(offer) {
  seatMap.innerHTML = "";

  for (let i = 1; i <= offer.totalSeats; i++) {
    const seat = document.createElement("button");
    seat.className = "seat";
    seat.textContent = i;

    const takenSeats = offer.totalSeats - offer.emptySeats;

    if (i <= takenSeats) {
      seat.classList.add("taken");
      seat.disabled = true;
    } else {
      seat.addEventListener("click", () => {
        seat.classList.toggle("selected");

        if (selectedSeats.includes(i)) {
          selectedSeats = selectedSeats.filter((seatNumber) => seatNumber !== i);
        } else {
          selectedSeats.push(i);
        }

        updateSeatSummary();
      });
    }

    seatMap.appendChild(seat);
  }
}

function updateSeatSummary() {
  selectedSeatsText.textContent = selectedSeats.length;

  const total = selectedSeats.length * selectedOffer.finalPrice;
  totalPriceText.textContent = "₹" + total;
}

function confirmBooking() {
  if (selectedSeats.length === 0) {
    alert("Please select at least one seat.");
    return;
  }

  const total = selectedSeats.length * selectedOffer.finalPrice;

  successDetails.innerHTML = `
    <strong>${selectedOffer.name}</strong><br />
    Seats: ${selectedSeats.join(", ")}<br />
    Discount: ${selectedOffer.discount}%<br />
    Total paid: <strong>₹${total}</strong>
  `;

  successPopup.classList.remove("hidden");
}

function findUserLocation() {
  if (!navigator.geolocation) {
    locationStatus.textContent = "Location is not supported by this browser.";
    return;
  }

  locationStatus.textContent = "Finding your location...";

  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };

      locationStatus.textContent = "Location found. Live offers updated.";

      const nearbyOffers = prepareOffers();
      renderOffers(nearbyOffers);

      const bestOffer = nearbyOffers.find((offer) => offer.isEligible);

      if (bestOffer) {
        showPopup(bestOffer);
      }
    },
    () => {
      locationStatus.textContent =
        "Location permission denied. Please allow location access.";
    },
    {
      enableHighAccuracy: true,
      timeout: 10000
    }
  );
}

findOffersButton.addEventListener("click", findUserLocation);
enableAlertsButton.addEventListener("click", enableNotifications);

radiusSelect.addEventListener("change", () => {
  if (userLocation) {
    renderOffers(prepareOffers());
  }
});

typeFilter.addEventListener("change", () => {
  if (userLocation) {
    renderOffers(prepareOffers());
  }
});

closePopupButton.addEventListener("click", closePopup);
maybeLaterButton.addEventListener("click", closePopup);

bookNowButton.addEventListener("click", () => {
  if (!selectedOffer) return;

  closePopup();
  openSeatSelection(selectedOffer);
});

confirmBookingButton.addEventListener("click", confirmBooking);

closeSuccessButton.addEventListener("click", () => {
  successPopup.classList.add("hidden");
  seatSection.classList.add("hidden");
});

// Live countdown updates every second.
setInterval(() => {
  document.querySelectorAll(".countdown").forEach((element) => {
    const offer = offers.find((item) => item.id === element.dataset.id);

    if (!offer) return;

    const minutesLeft = getMinutesLeft(offer);

    if (minutesLeft <= 0) {
      element.textContent = "Offer ended";
    } else {
      element.textContent = minutesLeft + " minutes left";
    }
  });
}, 1000);