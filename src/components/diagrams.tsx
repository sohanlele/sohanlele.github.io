import './diagrams.css'

export type DiagramId = 'map' | 'today' | 'fit' | 'handoff' | 'inside' | 'filing' | 'lesson'

function Step({ who, title, children, tone }: { who?: string; title: string; children: React.ReactNode; tone?: 'brain' | 'key' }) {
  return (
    <li className="dg-step" data-tone={tone}>
      {who && <span className="dg-who">{who}</span>}
      <strong>{title}</strong>
      <span>{children}</span>
    </li>
  )
}

const captions: Record<DiagramId, string> = {
  map: 'The whole harness. Claude and Codex both work from it, so I can switch between them.',
  today: 'A shortened example of what I get back. The answer comes from the notes, without opening a file.',
  fit: 'What is true about me, and what the harness does about it.',
  handoff: 'One task passed between two tools. Neither session talks to the other. Both use the brain.',
  inside: 'What is inside one project’s brain. They are all plain text files.',
  filing: 'How a finished session finds its project. The numbers here are an example.',
  lesson: 'A real correction from building this website, and what happened to it.',
}

const fit = [
  {
    me: 'I come from hardware and build software through AI.',
    harness: 'It explains code choices in plain words, says what each one costs me, and never leaves me a step only an engineer would know.',
  },
  {
    me: 'I decide faster when I can see something.',
    harness: 'If a choice is easy to undo, it shows me a real draft before asking questions.',
  },
  {
    me: 'I test ideas by arguing.',
    harness: 'It gives me one pick with the reason, tells me when I’m wrong, and holds its position when it’s right.',
  },
  {
    me: 'I switch between projects and tools all day.',
    harness: 'It works out which project I mean, and either tool can carry on from the other.',
  },
  {
    me: 'I care how my writing sounds.',
    harness: 'It follows my own writing guide, and a guard blocks filler phrases before I see them.',
  },
  {
    me: 'I want the last word.',
    harness: 'Publishing, sending and saving to a shared project all wait for my yes. “Done” has to come with proof.',
  },
]

export function Diagram({ id }: { id: DiagramId }) {
  return (
    <figure className="dg" data-id={id}>
      {id === 'map' && (
        <div className="dg-map">
          <p className="dg-me">
            <strong>Me</strong>
            <span>Always starting in the same place</span>
          </p>
          <div className="dg-hub">
            <strong>Personal brain</strong>
            <span>Life admin, deadlines, and a view of every project</span>
          </div>
          <ul className="dg-brains">
            <li>
              <strong>IRIX</strong>
              <span>Its own status, lessons and log</span>
            </li>
            <li>
              <strong>This website</strong>
              <span>Its own status, lessons and log</span>
            </li>
            <li>
              <strong>Every other project</strong>
              <span>Set up the same way from day one</span>
            </li>
          </ul>
          <ul className="dg-base">
            <li>
              <strong>Rules</strong>
              <span>How I like to work</span>
            </li>
            <li>
              <strong>Skills</strong>
              <span>Work I repeat</span>
            </li>
            <li>
              <strong>Guards</strong>
              <span>What gets stopped</span>
            </li>
            <li>
              <strong>Checks</strong>
              <span>Proof that it works</span>
            </li>
          </ul>
        </div>
      )}

      {id === 'today' && (
        <div className="dg-today">
          <p>What should I work on today?</p>
          <ul>
            <li>
              <strong>Personal</strong>
              <span>Finish the graduation paperwork. It has a deadline, so do it first.</span>
            </li>
            <li>
              <strong>This website</strong>
              <span>The redesign is ready. It is waiting for your yes to publish.</span>
            </li>
            <li>
              <strong>IRIX</strong>
              <span>Beta feedback is sorted into issues. Nothing is blocked.</span>
            </li>
          </ul>
        </div>
      )}

      {id === 'fit' && (
        <dl className="dg-fit">
          {fit.map((row) => (
            <div key={row.me}>
              <dt>{row.me}</dt>
              <dd>{row.harness}</dd>
            </div>
          ))}
        </dl>
      )}

      {id === 'handoff' && (
        <ol className="dg-flow">
          <Step who="Morning" title="Claude works">
            I ask for a change to a project. It makes the change and stops.
          </Step>
          <Step who="Automatic" title="The brain files it" tone="brain">
            What I asked and the result go into the project’s log. Claude updates the status.
          </Step>
          <Step who="Automatic" title="The brain briefs" tone="brain">
            My next message arrives with the status, lessons and recent work attached.
          </Step>
          <Step who="Afternoon" title="Codex continues">
            It starts from what Claude finished, with nothing for me to explain.
          </Step>
        </ol>
      )}

      {id === 'inside' && (
        <ul className="dg-sheets">
          <li>
            <strong>Status</strong>
            <span>What is happening now, what is next, what is blocked, and decisions already made</span>
            <em>Kept short by whichever AI did the work</em>
          </li>
          <li>
            <strong>Lessons</strong>
            <span>Mistakes made on this project, each with how to avoid it</span>
            <em>One line per correction</em>
          </li>
          <li>
            <strong>Daily log</strong>
            <span>Every request and its result, in order</span>
            <em>Written by the script, never deleted</em>
          </li>
          <li>
            <strong>Sessions</strong>
            <span>Which tool is working on what, and how long ago it last replied</span>
            <em>Written by the script, cleared after 30 idle days</em>
          </li>
        </ul>
      )}

      {id === 'filing' && (
        <div className="dg-filing">
          <p>
            <strong>A session ends</strong>
            <span>The script counts how often it worked in each project</span>
          </p>
          <ul>
            {[
              { name: 'This website', files: 14, won: true },
              { name: 'IRIX', files: 2, won: false },
              { name: 'Personal', files: 1, won: false },
            ].map((row) => (
              <li key={row.name} data-won={row.won}>
                <span>{row.name}</span>
                <i style={{ width: `${(row.files / 14) * 100}%` }} />
                <span>{row.files}</span>
              </li>
            ))}
          </ul>
          <p data-tone="brain">
            <strong>Filed under this website</strong>
            <span>The next session here will see it</span>
          </p>
        </div>
      )}

      {id === 'lesson' && (
        <ol className="dg-flow">
          <Step title="A mistake">The AI drew new pictures for four projects because the ones on the site looked weak.</Step>
          <Step title="I correct it">“Projects should use real images that are cleaned up.”</Step>
          <Step title="It becomes a lesson" tone="key">
            Search for the original photos and videos first. They were on the computer all along.
          </Step>
          <Step title="The next session knows" tone="brain">
            Claude or Codex, the lesson is in the brief before any work starts.
          </Step>
        </ol>
      )}
      <figcaption>{captions[id]}</figcaption>
    </figure>
  )
}
