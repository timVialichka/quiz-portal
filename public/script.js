document.addEventListener('DOMContentLoaded', () => {
  let gameData = null;
  let currentQuestion = {
    points: 0,
    categoryIndex: -1,
    questionIndex: -1
  };

  const modal = document.getElementById('question-modal');
  const manualModal = document.getElementById('manual-points-modal');
  const closeBtn = document.getElementById('question-close');
  const manualCloseBtn = document.getElementById('manual-close');
  const resetButton = document.getElementById('reset-button');
  const totalsBar = document.querySelector('.totals-bar');
  const toggleResultsButton = document.getElementById('toggle-results');
  const manualPointsButton = document.getElementById('manual-points-button');
  const manualInputsContainer = document.getElementById('manual-points-inputs');
  const manualSaveButton = document.getElementById('manual-points-save');
  
  // Close modal when clicking on X
  closeBtn.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  manualCloseBtn.addEventListener('click', () => {
    manualModal.style.display = 'none';
  });
  
  // Close modal when clicking outside of it
  window.addEventListener('click', (event) => {
    if (event.target === modal) {
      modal.style.display = 'none';
    }
    if (event.target === manualModal) {
      manualModal.style.display = 'none';
    }
  });
  
  // Reset button functionality
  resetButton.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset the game? This will clear all scores and make all questions available again.')) {
      resetGame();
    }
  });

  // Show/hide results totals
  toggleResultsButton.addEventListener('click', () => {
    const isVisible = totalsBar.classList.toggle('is-visible');
    toggleResultsButton.textContent = isVisible ? 'Hide Results' : 'Show Results';
  });

  manualPointsButton.addEventListener('click', () => {
    openManualPointsModal();
  });

  // Fetch game data from the API
  fetch('/api/game-data')
    .then(response => {
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      return response.json();
    })
    .then(data => {
      gameData = data;
      createGameBoard(data);
      updateTeamTotals(data.teams);
    })
    .catch(error => {
      console.error('Error fetching game data:', error);
      document.querySelector('.container').innerHTML = `
        <div style="color: white; text-align: center;">
          <h2>Error loading game data</h2>
          <p>${error.message}</p>
        </div>
      `;
    });

  function createGameBoard(data) {
    const gameBoard = document.getElementById('game-board');
    gameBoard.innerHTML = ''; // Clear existing board
    
    // Get number of categories and questions per category
    const numCategories = data.categories.length;
    const numQuestions = data.categories[0].questions.length;
    
    // Create category titles row
    const categoryRow = document.createElement('div');
    categoryRow.className = 'board-row';
    
    data.categories.forEach(category => {
      const titleCell = document.createElement('div');
      titleCell.className = 'board-cell category-title';
      titleCell.textContent = category.title;
      categoryRow.appendChild(titleCell);
    });
    
    gameBoard.appendChild(categoryRow);
    
    // Create question rows
    for (let i = 0; i < numQuestions; i++) {
      const questionRow = document.createElement('div');
      questionRow.className = 'board-row';
      
      for (let j = 0; j < numCategories; j++) {
        const question = data.categories[j].questions[i];
        const cell = document.createElement('div');
        cell.className = question.used ? 'board-cell question-cell used' : 'board-cell question-cell';
        cell.textContent = question.points;
        cell.dataset.points = question.points;
        cell.dataset.youtubeLink = question.youtubeLink;
        cell.dataset.categoryIndex = j;
        cell.dataset.questionIndex = i;
        cell.dataset.categoryName = data.categories[j].title;
        // Add title to dataset if available
        if (question.title) {
          cell.dataset.title = question.title;
        }
        
        cell.addEventListener('click', (event) => {
          if (!question.used) {
            openQuestionModal(
              question.youtubeLink, 
              question.points, 
              j, 
              i,
              data.categories[j].title,
              question.title,
              question.question
            );
          }
        });
        
        questionRow.appendChild(cell);
      }
      
      gameBoard.appendChild(questionRow);
    }
  }

  function openQuestionModal(youtubeLink, points, categoryIndex, questionIndex, categoryName, title, questionText) {
    // Update modal header with category and points
    document.getElementById('modal-category').textContent = categoryName;
    document.getElementById('modal-points').textContent = `Points: ${points}`;

    // Display question text if available
    const questionElement = document.getElementById('modal-question');
    const hasQuestionText = Boolean(questionText && questionText.trim());
    questionElement.textContent = hasQuestionText ? questionText : '';
    questionElement.style.display = hasQuestionText ? '' : 'none';

    // Display title if available
    // const headerElement = document.getElementById('modal-category');
    // if (title) {
    //   headerElement.innerHTML = `${categoryName}: <span class="question-title">${title}</span>`;
    // } else {
    //   headerElement.textContent = categoryName;
    // }

    // Reveal answer
    const revealBtn = document.getElementById('reveal-answer')
    revealBtn.innerText = 'Reveal Answer'
    revealBtn.addEventListener('click', () => {
      revealBtn.innerText = title
    })
    
    // Update YouTube link
    const answerBtn = document.getElementById('youtube-link');
    const hasYoutubeLink = Boolean(youtubeLink && youtubeLink.trim());
    answerBtn.href = hasYoutubeLink ? youtubeLink : '#';
    answerBtn.parentElement.style.display = hasYoutubeLink ? '' : 'none';
    
    // Set current question details
    currentQuestion = {
      points: points,
      categoryIndex: categoryIndex,
      questionIndex: questionIndex
    };
    
    // Create team buttons
    const teamButtonsContainer = document.getElementById('team-buttons');
    teamButtonsContainer.innerHTML = '';
    
    // Add a "Skip" button to mark as used without awarding points
    const skipBtn = document.createElement('button');
    skipBtn.className = 'team-btn skip-btn';
    skipBtn.textContent = 'Skip (No Points)';
    
    skipBtn.addEventListener('click', () => {
      markQuestionAsUsed(categoryIndex, questionIndex);
      modal.style.display = 'none';
    });
    
    teamButtonsContainer.appendChild(skipBtn);
    
    // Add team buttons
    gameData.teams.forEach((team, index) => {
      const teamBtn = document.createElement('button');
      teamBtn.className = 'team-btn';
      teamBtn.textContent = `Award to ${team.name}`;
      
      teamBtn.addEventListener('click', () => {
        awardPointsToTeam(index, points, categoryIndex, questionIndex);
        modal.style.display = 'none';
      });
      
      teamButtonsContainer.appendChild(teamBtn);
    });

    // Show modal
    modal.style.display = 'block';
  }

  function openManualPointsModal() {
    if (!gameData) {
      return;
    }

    manualInputsContainer.innerHTML = '';

    gameData.teams.forEach((team, index) => {
      const row = document.createElement('div');
      row.className = 'manual-row';

      const label = document.createElement('label');
      label.setAttribute('for', `manual-score-${index}`);
      label.textContent = team.name;

      const input = document.createElement('input');
      input.type = 'number';
      input.id = `manual-score-${index}`;
      input.value = '';
      input.dataset.teamIndex = index;
      input.step = '1';
      input.inputMode = 'numeric';

      row.appendChild(label);
      row.appendChild(input);
      manualInputsContainer.appendChild(row);
    });

    manualModal.style.display = 'block';
  }

  function markQuestionAsUsed(categoryIndex, questionIndex) {
    // Mark question as used using API
    fetch('/api/mark-question-used', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categoryIndex, questionIndex })
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        // Update game data and refresh board
        gameData = data.gameData;
        createGameBoard(gameData);
      } else {
        console.error('Error marking question as used:', data.error);
      }
    })
    .catch(error => {
      console.error('Error marking question as used:', error);
    });
  }

  function awardPointsToTeam(teamIndex, points, categoryIndex, questionIndex) {
    // Update team score and mark question as used
    fetch('/api/update-score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        teamIndex, 
        points,
        categoryIndex,
        questionIndex
      })
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        // Update displayed team totals
        updateTeamTotals(data.teams);
        
        // Update game data and refresh board
        gameData = data.gameData;
        createGameBoard(gameData);
      } else {
        console.error('Error updating score:', data.error);
      }
    })
    .catch(error => {
      console.error('Error updating score:', error);
    });
  }

  function resetGame() {
    fetch('/api/reset-game', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        // Update game data and refresh board
        gameData = data.gameData;
        createGameBoard(gameData);
        updateTeamTotals(data.gameData.teams);
      } else {
        console.error('Error resetting game:', data.error);
      }
    })
    .catch(error => {
      console.error('Error resetting game:', error);
    });
  }

  function updateTeamTotals(teams) {
    const teamsContainer = document.getElementById('teams-totals');
    teamsContainer.innerHTML = '';
    
    teams.forEach(team => {
      const teamTotal = document.createElement('div');
      teamTotal.className = 'team-total';
      
      teamTotal.innerHTML = `
        <div class="team-name">${team.name}</div>
        <div class="team-points">${team.score}</div>
      `;
      
      teamsContainer.appendChild(teamTotal);
    });
  }

  manualSaveButton.addEventListener('click', () => {
    const deltas = [];
    const inputs = manualInputsContainer.querySelectorAll('input[data-team-index]');
    let hasInvalid = false;

    inputs.forEach((input) => {
      const rawValue = input.value.trim();
      if (rawValue === '') {
        deltas.push(0);
        return;
      }
      const score = Number.parseInt(rawValue, 10);
      if (Number.isNaN(score)) {
        hasInvalid = true;
        return;
      }
      deltas.push(score);
    });

    if (hasInvalid) {
      alert('Please enter valid numbers for all teams.');
      return;
    }

    fetch('/api/add-points', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deltas })
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        updateTeamTotals(data.teams);
        gameData = data.gameData;
        manualModal.style.display = 'none';
      } else {
        console.error('Error saving manual points:', data.error);
      }
    })
    .catch(error => {
      console.error('Error saving manual points:', error);
    });
  });
});
