// A bookkeeping service checking its offer against what café owners say they need.
export const title = "Bookkeeping for café owners";
export const full = {
  customer: "Owners of one or two cafés who do the books themselves on Sunday night",
  needs: [
    { id: "n1", need: "Know by Monday whether last week made money", matters: 5, today: "Guess from the bank balance", answer: "A one-page profit summary every Monday at 7 am", proof: "paid" },
    { id: "n2", need: "Stop typing in supplier invoices", matters: 5, today: "Keep them in a shoebox until month end", answer: "Take a photo and we enter it", proof: "tried" },
    { id: "n3", need: "Never be late with a tax return", matters: 4, today: "Pay an accountant a rush fee", answer: "We file it and send a reminder two weeks before", proof: "said" },
    { id: "n4", need: "See which drinks lose money", matters: 5, today: "Nothing", answer: "", proof: "none" },
    { id: "n5", need: "Pay staff correctly when shifts change", matters: 4, today: "Fix it in the next pay run", answer: "", proof: "none" },
    { id: "n6", need: "Share the numbers with a business partner", matters: 2, today: "Send screenshots", answer: "A second login", proof: "none" },
  ],
  extras: ["A 40-page quarterly report", "Currency conversion"],
};
export const sparse = {};
