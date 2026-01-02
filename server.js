const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const dataFile = 'data.json'

// Middleware for parsing JSON bodies
app.use(express.json());

// Serve static files from 'public' directory
app.use(express.static('public'));

// API endpoint to get game data
app.get('/api/game-data', (req, res) => {
  try {
    const data = fs.readFileSync(path.join(__dirname, dataFile), 'utf8');
    res.json(JSON.parse(data));
  } catch (err) {
    console.error('Error reading game data:', err);
    res.status(500).json({ error: 'Failed to retrieve game data' });
  }
});

// API endpoint to update team scores
app.post('/api/update-score', (req, res) => {
  try {
    const { teamIndex, points, categoryIndex, questionIndex } = req.body;
    
    // Read current data
    const dataPath = path.join(__dirname, dataFile);
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Update team score
    if (teamIndex >= 0 && teamIndex < data.teams.length) {
      data.teams[teamIndex].score += points;
      
      // Mark question as used
      if (categoryIndex !== undefined && questionIndex !== undefined) {
        data.categories[categoryIndex].questions[questionIndex].used = true;
      }
      
      // Write updated data back to file
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
      
      res.json({ success: true, teams: data.teams, gameData: data });
    } else {
      res.status(400).json({ error: 'Invalid team index' });
    }
  } catch (err) {
    console.error('Error updating team score:', err);
    res.status(500).json({ error: 'Failed to update team score' });
  }
});

// API endpoint to mark a question as used without awarding points
app.post('/api/mark-question-used', (req, res) => {
  try {
    const { categoryIndex, questionIndex } = req.body;
    
    // Read current data
    const dataPath = path.join(__dirname, dataFile);
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Mark question as used
    data.categories[categoryIndex].questions[questionIndex].used = true;
    
    // Write updated data back to file
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
    
    res.json({ success: true, gameData: data });
  } catch (err) {
    console.error('Error marking question as used:', err);
    res.status(500).json({ error: 'Failed to mark question as used' });
  }
});

// API endpoint to reset the game
app.post('/api/reset-game', (req, res) => {
  try {
    // Read current data
    const dataPath = path.join(__dirname, dataFile);
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Reset all team scores to 0
    data.teams.forEach(team => {
      team.score = 0;
    });
    
    // Reset all questions to unused
    data.categories.forEach(category => {
      category.questions.forEach(question => {
        question.used = false;
      });
    });
    
    // Write updated data back to file
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
    
    res.json({ success: true, gameData: data });
  } catch (err) {
    console.error('Error resetting game:', err);
    res.status(500).json({ error: 'Failed to reset game' });
  }
});

// API endpoint to add points manually
app.post('/api/add-points', (req, res) => {
  try {
    const { deltas } = req.body;

    if (!Array.isArray(deltas)) {
      return res.status(400).json({ error: 'Deltas must be an array' });
    }

    const dataPath = path.join(__dirname, dataFile);
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

    if (deltas.length !== data.teams.length) {
      return res.status(400).json({ error: 'Delta count does not match teams' });
    }

    data.teams.forEach((team, index) => {
      const value = Number(deltas[index]);
      if (!Number.isFinite(value)) {
        throw new Error('Invalid delta value');
      }
      team.score += value;
    });

    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));

    res.json({ success: true, teams: data.teams, gameData: data });
  } catch (err) {
    console.error('Error adding manual points:', err);
    res.status(500).json({ error: 'Failed to add manual points' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
