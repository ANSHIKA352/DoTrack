import extractTasks from './utils/extractTasks.js';

const sample = `
I used to procrastinate a lot in college. Wake up at 6am every day.
Avoid checking your phone for the first hour. This one habit changed my life.
Write down 3 things you're grateful for. Don't forget to subscribe and hit the bell icon.
Meditate for 10 minutes daily. Limit social media to 30 minutes a day.
`;

console.log(extractTasks(sample));