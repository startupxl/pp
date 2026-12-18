// A founder's investor-update story, written as a hero's journey (the customer is the hero).
const stage = (id, label, prompt, text) => ({ id, label, prompt, text });
export const title = "Series A story";
export const full = {
  stages: [
    stage("ordinary_world", "Ordinary World", "What did life/the market look like before the problem?", "Small clinics booked patients by phone and paper diaries; front desks spent 3 hours a day on calls."),
    stage("call_to_adventure", "Call to Adventure", "What triggered the need for change?", "In 2024 the NHS asked clinics to offer online booking within a year."),
    stage("refusal", "Refusal of the Call", "Why didn't an obvious solution already exist?", "Existing tools cost over £300 a month and took weeks to set up, so most clinics waited."),
    stage("mentor", "Meeting the Mentor", "What insight, advisor, or data unlocked the path forward?", "A practice manager in Leeds showed us her clinic only needed three appointment types."),
    stage("threshold", "Crossing the Threshold", "What was the first bold move / launch?", "We launched a £29 plan that sets up in 10 minutes, and signed 12 clinics in the first month."),
    stage("trials", "Tests, Allies, Enemies", "What obstacles and competitors did you face?", "Two incumbents cut prices; a GP federation became our first reseller."),
    stage("ordeal", "The Ordeal", "What was the make-or-break moment?", "In October a calendar sync bug double-booked 40 patients. We called every one of them that day."),
    stage("reward", "Reward", "What did you win or learn from the ordeal?", ""),
    stage("return", "The Return / New World", "What does the world look like now, and what's next?", ""),
  ],
};
export const sparse = {};
