import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 
  gradeActivitySubmission, 
  buildDetailedQuestionReviews, 
  evaluateQuestionAnswer,
  parseQuestions
} from '../lib/services/grading.service';

test('parseQuestions correctly parses JSON string and arrays', () => {
  const jsonQuestions = JSON.stringify([{ id: 'q1', type: 'MCQ', maxScore: 1 }]);
  assert.equal(parseQuestions(jsonQuestions).length, 1);
  assert.equal(parseQuestions([{ id: 'q1', type: 'MCQ' }]).length, 1);
  assert.equal(parseQuestions('invalid json').length, 0);
  assert.equal(parseQuestions(null).length, 0);
});

test('evaluateQuestionAnswer handles MCQ correctly', () => {
  const q = { id: 'q1', type: 'MCQ', correctIndex: 2, maxScore: 5 };
  
  const correct = evaluateQuestionAnswer(q, '2');
  assert.equal(correct.isCorrect, true);
  assert.equal(correct.earnedScore, 5);

  const incorrect = evaluateQuestionAnswer(q, '1');
  assert.equal(incorrect.isCorrect, false);
  assert.equal(incorrect.earnedScore, 0);
});

test('evaluateQuestionAnswer handles PARSON code blocks', () => {
  const q = { id: 'q2', type: 'PARSON', correctCode: 'const a = 10; const b = 20;', maxScore: 10 };
  
  const correctArray = evaluateQuestionAnswer(q, ['const a = 10;', ' const b = 20;']);
  assert.equal(correctArray.isCorrect, true);
  assert.equal(correctArray.earnedScore, 10);

  const correctString = evaluateQuestionAnswer(q, 'const a=10; const b=20;');
  assert.equal(correctString.isCorrect, true);
  assert.equal(correctString.earnedScore, 10);

  const incorrect = evaluateQuestionAnswer(q, 'const a = 5;');
  assert.equal(incorrect.isCorrect, false);
  assert.equal(incorrect.earnedScore, 0);
});

test('gradeActivitySubmission calculates overall percentage and flags manual grading', () => {
  const questions = [
    { id: 'q1', type: 'MCQ', correctIndex: 1, maxScore: 10 },
    { id: 'q2', type: 'DEBUG', correctedCode: 'return true;', maxScore: 10 },
    { id: 'q3', type: 'ESSAY', maxScore: 20 },
  ];

  const answers = {
    q1: 1,
    q2: 'return true;',
    q3: 'My essay submission',
  };

  const result = gradeActivitySubmission(questions, answers);
  assert.equal(result.hasManualGrading, true);
  assert.equal(result.score, null); // Manual grading causes score to be null until graded
  assert.equal(result.earnedScore, 20);
  assert.equal(result.totalMaxScore, 40);
  assert.equal(result.rawCalculatedScore, 50); // (20 / 40) * 100
});

test('buildDetailedQuestionReviews produces accurate breakdown for review screen', () => {
  const questions = [
    { id: 'q1', type: 'MCQ', correctIndex: 0, prompt: 'What is 2+2?', maxScore: 2, options: ['4', '5'] },
  ];

  const answers = { q1: 0 };
  const review = buildDetailedQuestionReviews(questions, answers, 100);

  assert.equal(review.detailedQuestions.length, 1);
  assert.equal(review.detailedQuestions[0].isCorrect, true);
  assert.equal(review.detailedQuestions[0].earnedScore, 2);
  assert.equal(review.detailedQuestions[0].studentAnswer, 0);
  assert.equal(review.rawScore, 2);
});
