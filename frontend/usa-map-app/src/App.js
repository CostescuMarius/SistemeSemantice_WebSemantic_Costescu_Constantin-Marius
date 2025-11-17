import React, { useState } from "react";
import USAMap from "react-usa-map";
import { Grid, Typography, Paper } from "@mui/material";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";


function App() {
  const stateNames = {
    AL: "Alabama",
    AK: "Alaska",
    AZ: "Arizona",
    AR: "Arkansas",
    CA: "California",
    CO: "Colorado",
    CT: "Connecticut",
    DE: "Delaware",
    FL: "Florida",
    GA: "Georgia",
    HI: "Hawaii",
    ID: "Idaho",
    IL: "Illinois",
    IN: "Indiana",
    IA: "Iowa",
    KS: "Kansas",
    KY: "Kentucky",
    LA: "Louisiana",
    ME: "Maine",
    MD: "Maryland",
    MA: "Massachusetts",
    MI: "Michigan",
    MN: "Minnesota",
    MS: "Mississippi",
    MO: "Missouri",
    MT: "Montana",
    NE: "Nebraska",
    NV: "Nevada",
    NH: "New Hampshire",
    NJ: "New Jersey",
    NM: "New Mexico",
    NY: "New York",
    NC: "North Carolina",
    ND: "North Dakota",
    OH: "Ohio",
    OK: "Oklahoma",
    OR: "Oregon",
    PA: "Pennsylvania",
    RI: "Rhode Island",
    SC: "South Carolina",
    SD: "South Dakota",
    TN: "Tennessee",
    TX: "Texas",
    UT: "Utah",
    VT: "Vermont",
    VA: "Virginia",
    WA: "Washington",
    WV: "West Virginia",
    WI: "Wisconsin",
    WY: "Wyoming"
  };

  const [selectedState, setSelectedState] = useState("");
  const [populationData, setPopulationData] = useState([]);

  const mapHandler = (event) => {
    const stateAbbr = event.target.dataset.name;
    const fullName = stateNames[stateAbbr];

    console.log(stateAbbr, fullName);
    setSelectedState(stateAbbr);

    sendState(fullName);

    statesCustomConfig();
  };


  const statesCustomConfig = () => {
    return {
      [selectedState]: {
        fill: "#ff0000",
      },
    };
  };

  const sendState = async (state) => {
    const res = await fetch("http://localhost:5000/state_wikidata", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ state }),
    });

    const data = await res.json();

    getPopulationByYears(data.infos[0]);

    console.log(data.infos);
  };


  const getPopulationByYears = async (wikidata_id) => {
    console.log(wikidata_id)
    const res = await fetch("http://localhost:5000/state_population", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ wikidata_id }),
    });

    const data = await res.json();

    const chartData = data.population.map(item => ({
      year: item.year ? new Date(item.year).getFullYear() : "Unknown",
      population: item.population
    }));

    setPopulationData(chartData);
    console.log(data.population);
  };


  return (
    <Grid container spacing={2} style={{ height: "100vh", padding: "20px" }}>
      <Grid item xs={4}>
        <Paper elevation={3} style={{padding: "20px", width: "100%", maxWidth: "600px" }}>
          <div style={{ transform: "scale(0.65)", transformOrigin: "center left" }}>
            <USAMap onClick={mapHandler} customize={statesCustomConfig()}/>
          </div>
        </Paper>
      </Grid>
      <Grid item xs={8}>
        <Paper elevation={3} style={{ padding: "20px", height: "88%", width: "750px"}}>
          <Typography variant="h6" gutterBottom>
            Population
          </Typography>
          {populationData.length > 0 ? (
            <ResponsiveContainer>
              <LineChart
                data={populationData}
                margin={{ top: 20, right: 30, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis 
                  tickFormatter={(value) => {
                    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
                    if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
                    return value;
                  }}
                />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="population" stroke="#8884d8" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Typography>Select any state!</Typography>
          )}
        </Paper>
      </Grid>
    </Grid>
  );
}

export default App;
