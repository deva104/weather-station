const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// readings are kept in an array (no database used)
let readings = [
  { station: "Pune", date: "2026-12-03", temperature: 29, humidity: 48, wind: 12 },
  { station: "Mumbai", date: "2026-12-03", temperature: 32, humidity: 71, wind: 18 },
  { station: "Pune", date: "2026-12-04", temperature: 28, humidity: 52, wind: 10 }
];

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ---------- middleware ----------
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

// my logger middleware - prints every request in terminal
app.use(function (req, res, next) {
  let time = new Date().toLocaleTimeString();
  console.log(time + "  " + req.method + "  " + req.url);
  next();
});

// finds total, average and max temperature
function getSummary(list) {
  if (list.length == 0) {
    return { total: 0, avg: "-", max: "-" };
  }
  let sum = 0;
  let max = list[0].temperature;
  for (let i = 0; i < list.length; i++) {
    sum = sum + list[i].temperature;
    if (list[i].temperature > max) {
      max = list[i].temperature;
    }
  }
  return { total: list.length, avg: (sum / list.length).toFixed(1), max: max };
}

// server side validation for the form
function validateReading(req, res, next) {
  let station = (req.body.station || "").trim();
  let date = req.body.date;
  let temperature = req.body.temperature;
  let humidity = req.body.humidity;
  let wind = req.body.wind;
  let errors = [];

  if (station == "") {
    errors.push("Station name is required");
  } else if (!/^[A-Za-z ]+$/.test(station)) {
    errors.push("Station name should have only letters");
  }

  if (date == "") {
    errors.push("Date is required");
  } else if (new Date(date) > new Date()) {
    errors.push("Date cannot be in the future");
  }

  if (temperature == "" || isNaN(temperature) || temperature < -50 || temperature > 60) {
    errors.push("Temperature must be between -50 and 60 °C");
  }
  if (humidity == "" || isNaN(humidity) || humidity < 0 || humidity > 100) {
    errors.push("Humidity must be between 0 and 100 %");
  }
  if (wind == "" || isNaN(wind) || wind < 0 || wind > 200) {
    errors.push("Wind speed must be between 0 and 200 km/h");
  }

  if (errors.length > 0) {
    // send the form back with errors and old values
    return res.status(400).render("add", { errors: errors, data: req.body });
  }
  next();
}

// ---------- routes ----------
app.get("/", function (req, res) {
  res.render("index", {
    heading: "All Readings",
    readings: readings,
    summary: getSummary(readings)
  });
});

app.get("/add", function (req, res) {
  res.render("add", { errors: [], data: {} });
});

app.post("/add", validateReading, function (req, res) {
  let newReading = {
    station: req.body.station.trim(),
    date: req.body.date,
    temperature: Number(req.body.temperature),
    humidity: Number(req.body.humidity),
    wind: Number(req.body.wind)
  };
  readings.push(newReading);
  res.redirect("/");
});

// readings of one station (route parameter)
app.get("/station/:name", function (req, res) {
  let name = req.params.name.toLowerCase();
  let list = readings.filter(function (r) {
    return r.station.toLowerCase() == name;
  });
  res.render("index", {
    heading: "Readings of " + req.params.name,
    readings: list,
    summary: getSummary(list)
  });
});

// same data in JSON form
app.get("/api/readings", function (req, res) {
  res.json(readings);
});

// ---------- error handling ----------
app.use(function (req, res) {
  res.status(404).render("error", { code: 404, message: "Page not found" });
});

app.use(function (err, req, res, next) {
  console.log(err.message);
  res.status(500).render("error", { code: 500, message: "Something went wrong on the server" });
});

app.listen(PORT, function () {
  console.log("Server started on port " + PORT);
});
