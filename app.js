function shuffle(src) {
  const copy = [...src];
  const n = copy.length;
  for (let i = 0; i < n; i++) {
    const a = copy[i];
    const j = Math.floor(Math.random() * n);
    const b = copy[j];
    copy[i] = b;
    copy[j] = a;
  }
  if (typeof src === "string") return copy.join("");
  return copy;
}

const { useState, useEffect, useRef } = React;




const WORDS = [
  'cat','dog','cow','goat','horse',
  'lion','tiger','elephant','snake','monkey',
  'zebra','sheep','rabbit','bear','camel'
];


function norm(s) {
  if (!s) return "";
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}


function scrambleOne(word) {
  if (!word) return "";
  let out = shuffle(word);
  let tries = 0;
  while (out === word && tries < 5) { out = shuffle(word); tries++; }
  return out;
}

/* fresh game */
function fresh() {
  const ordered = shuffle(WORDS.map(norm));
  const current = ordered[0] || "";
  return {
    wordsAll: ordered.slice(),          
    queue: ordered.slice(1),            
    current,                            
    scrambled: scrambleOne(current),
    points: 0,
    strikes: 0,
    passes: 3,
    maxStrikes: 3,
    status: "playing",                  
    message: ""                         
  };
}


function nextState(state) {
  const next = state.queue[0] || "";
  const rest = state.queue.slice(1);
  return {
    ...state,
    queue: rest,
    current: next,
    scrambled: next ? scrambleOne(next) : ""
  };
}


function settle(state) {
  const noWordsLeft = state.current === "" && state.queue.length === 0;
  if (noWordsLeft) return { ...state, status: "won", message: "All words completed." };
  if (state.strikes >= state.maxStrikes) return { ...state, status: "lost", message: "Maximum strikes reached." };
  return state;
}


function save(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function App() {
  const cached = load();
  const [game, setGame] = useState(cached || fresh());
  const [guess, setGuess] = useState("");
  const inputRef = useRef(null);


  useEffect(() => { save(game); }, [game]);

  
  useEffect(() => { inputRef.current?.focus(); }, [game.status]);

  function onSubmit(e) {
    e.preventDefault();
    if (game.status !== "playing") return;

    const val = norm(guess);
    setGuess("");
    if (!val) return;

    if (val === norm(game.current)) {
      let next = nextState({ ...game, points: game.points + 1, message: "Correct!" });
      next = settle(next);
      setGame(next);
    } else {
      let next = { ...game, strikes: game.strikes + 1, message: "Incorrect." };
      next = settle(next);
      setGame(next);
    }
  }

  function onPass() {
    if (game.status !== "playing") return;
    if (game.passes <= 0) return;
    let next = nextState({ ...game, passes: game.passes - 1, message: "Passed." });
    next = settle(next);
    setGame(next);
  }

  function onRestart() {
    const s = fresh();
    setGame(s);
    setGuess("");
    save(s);
    inputRef.current?.focus();
  }

  const passDisabled = game.status !== "playing" || game.passes <= 0;
  const remaining = game.current ? 1 + game.queue.length : 0;

  const msgClass =
    game.message === "Correct!" ? "message correct" :
    game.message === "Incorrect." ? "message incorrect" : "message";

  return (
    <div className="container">
      <h1>Scramble</h1>
      <p>Guess the unscrambled word. Enter submits. No page refresh.</p>

      {game.status === "playing" && (
        <div>
          <div className="word-box">{game.scrambled || "—"}</div>

          <form className="row" onSubmit={onSubmit} autoComplete="off">
            <input
              ref={inputRef}
              type="text"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder="Type your guess"
            />
            <button type="submit">Guess</button>
            <button type="button" onClick={onPass} disabled={passDisabled}>Pass</button>
          </form>

          <div className="stats">
            <span className="tag">Points: {game.points}</span>
            <span className="tag">Strikes: {game.strikes} / {game.maxStrikes}</span>
            <span className="tag">Passes: {game.passes}</span>
            <span className="tag">Remaining: {remaining}</span>
          </div>

          {game.message ? <div className={msgClass}>{game.message}</div> : null}

          <p style={{ marginTop: 10 }}>
            Progress is saved to Local Storage. Closing or reloading resumes the same game.
          </p>
        </div>
      )}

      {game.status !== "playing" && (
        <div className="center">
          <div className="big">{game.status === "won" ? "You Won!" : "Game Over"}</div>
          <p>{game.message}</p>
          <div className="stats" style={{ justifyContent: "center" }}>
            <span className="tag">Final Points: {game.points}</span>
            <span className="tag">Strikes: {game.strikes} / {game.maxStrikes}</span>
          </div>
          <div className="row" style={{ justifyContent: "center", marginTop: 16 }}>
            <button onClick={onRestart}>Play Again</button>
          </div>
        </div>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);