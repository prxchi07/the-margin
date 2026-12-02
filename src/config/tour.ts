/*
  The first-login tour, one entry per step. `target` is the data-tour name of
  the thing to point at (several, because phones show different buttons: the
  first one that's visible is used; none visible = a card in the middle).
*/
export type TourStep = { id: string; targets: string[]; title: string; text: string; keyboard?: boolean }; // keyboard = left out on phones

export const tourSteps: TourStep[] = [
  { id: "welcome", targets: [], title: "Welcome to The Margin", text: "Your semester on one page. This takes about a minute, and you can skip it any time." },
  { id: "menu", targets: ["menu", "menu-phone"], title: "Five places to go", text: "Today is your front page. Plan has tasks and the calendar. Subjects has attendance and grades. Study has the focus timer and flashcards. Pages is for writing. Look for the tabs at the top of each." },
  { id: "subjects", targets: ["section-subjects", "section-subjects-phone"], title: "Start with your subjects", text: "Upload a syllabus PDF or photo and it fills in the units for you to check. Each subject then keeps its own pages and files." },
  { id: "notepad", targets: ["notepad", "tools"], title: "A notepad, always beside you", text: "Open it on any page and write or speak. It saves by itself and turns into a normal page." },
  { id: "ai", targets: ["tool-ai", "tools"], title: "Ask AI about your own material", text: "It answers from your syllabus, notes and pages, and shows where each answer came from. Your mood log is never shared with it." },
  { id: "mood", targets: ["tool-mood", "tools"], title: "One tap for your mood", text: "Log how you feel in a second. Only you can see it." },
  { id: "pet", targets: ["tool-pet", "tools"], title: "Meet your companion", text: "Adopt a 3D pet that studies beside you. Finish things to earn it treats. It never gets hungry or sad." },
  { id: "quickbar", keyboard: true, targets: ["quickbar"], title: "Jump anywhere", text: "Press ⌘K (Ctrl K on Windows) to open any page, or type a task like “DBMS quiz friday high” to add it." },
  { id: "account", targets: ["account", "tools"], title: "Make it yours", text: "Your name opens Settings (on phones, use the round button, then the list icon). Choose a theme, your branch, and build your own look: 3D scene, colours, texture and timer. You can replay this tour from there too." },
];
