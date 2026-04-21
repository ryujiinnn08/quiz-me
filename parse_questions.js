const fs = require('fs');

function parseQuestions(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  const questions = [];
  let currentQuestion = null;
  
  // We'll need to figure out the correct answer. The user didn't mark the correct answers in the prompt, so I will have to either infer them or just set them to 0 and let the user edit them.
  // Oh wait, the user didn't mark the correct answers. Let me check the prompt carefully.
  // Q: "Who defines globalization as the "expansion and intensification of social relations and consciousness across world-time and world-space"?"
  // A. Kenichi Ohmae B. Manfred Steger C. Arjun Appadurai D. Thomas Friedman
  // There are no correct answers specified. So I will default to 0 for correct, and mention it.
  
  // Actually, wait, some questions in the prompt DO NOT have answers marked.
  // "Who defines globalization as..."
  
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    
    // Check if it's a question (either starts with a number or just a standalone sentence ending in ? or :)
    if (line.match(/^\d+\./) || (currentQuestion === null && !line.match(/^[A-D][\.\)]/))) {
      if (currentQuestion) questions.push(currentQuestion);
      currentQuestion = {
        question: line.replace(/^\d+\.\s*/, ''),
        choices: [],
        correct: 0, // default
        explanation: "Correct answer needs to be set."
      };
    } else if (line.match(/^[A-D][\.\)]/)) {
      if (currentQuestion) {
        currentQuestion.choices.push(line.replace(/^[A-D][\.\)]\s*/, ''));
      }
    }
    i++;
  }
  if (currentQuestion) questions.push(currentQuestion);
  return questions;
}

const cwTxt = fs.readFileSync('contemporary.txt', 'utf8');
const rizalTxt = fs.readFileSync('rizal.txt', 'utf8');

const cwQs = parseQuestions(cwTxt);
const rizalQs = parseQuestions(rizalTxt);

fs.writeFileSync('contemporary.json', JSON.stringify(cwQs, null, 2));
fs.writeFileSync('rizal.json', JSON.stringify(rizalQs, null, 2));

console.log(`Parsed ${cwQs.length} CW questions and ${rizalQs.length} Rizal questions.`);
