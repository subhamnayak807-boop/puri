# Soul of Puri storefront

A dependency-free prototype storefront and admin dashboard for Soul of Puri — “Bringing the Essence of Puri to Every Home.”

## Preview locally

Run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000` for the store or `http://localhost:8000/admin.html` for the admin panel.

## Current prototype behavior

- Products, cart, orders and admin changes are saved in the current browser using `localStorage`.
- Guest order tracking uses the generated order number and checkout mobile number.
- The complimentary flag is automatically attached to orders with a subtotal of ₹1,000 or more.
- Checkout records an order but does not yet take a live payment or book a courier shipment.

For production, connect the interface to a secured backend/database, add administrator authentication, a payment gateway, messaging/OTP service and courier integration.
