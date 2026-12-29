# Map & Geospatial Behavior Spec — `mysuru-jan11`

## 1. Key Reference Coordinates
- **Infosys Mysuru Campus (Hebbal):** `[12.3578, 76.5925]`
- **Mysuru Junction / City Center:** `[12.2958, 76.6394]`
- **Kempegowda Int'l Airport (BLR):** `[13.1986, 77.7066]`
- **Default India Overview:** Center `[20.5937, 78.9629]`, Zoom `4`

## 2. Origin City Coordinate Lookup (`packages/shared/src/cities.ts`)
- Delhi / NCR: `[28.6139, 77.2090]`
- Noida: `[28.5355, 77.3910]`
- Gurugram: `[28.4595, 77.0266]`
- Jamshedpur: `[22.8046, 86.2029]`
- Mumbai: `[19.0760, 72.8777]`
- Kolkata: `[22.5726, 88.3639]`
- Hyderabad: `[17.3850, 78.4867]`
- Bengaluru: `[12.9716, 77.5946]`

## 3. Auto-Zoom Camera State Machine
| `live_states.status` | Map Camera Action | Drawn Overlay |
| :--- | :--- | :--- |
| `PLANNING` / `BOARDING` | `fitBounds([origin, campus])` with `padding: [45, 45]` | Dashed preview polyline (`#FFFC00`, `dashArray: "6 8"`) |
| `IN_TRANSIT` | `fitBounds([origin, campus])` with `padding: [45, 45]` | Dashed polyline (`#FFFC00`) + origin & campus markers |
| `REACHED_CITY` | `fitBounds([cityHub, campus])` with `padding: [55, 55]` | Dashed blue polyline (`#3B82F6`) from BLR/MYS hub to campus |
| `EN_ROUTE_CAMPUS` | `flyTo(campusMidpoint, 13)` | Highlighted blue corridor into Hebbal Industrial Area |
| `ON_CAMPUS` | `flyTo([12.3578, 76.5925], 15)` | Pulsing green `circleMarker` (`#22C55E`) + *"Arrived at Infosys Campus!"* popup |
