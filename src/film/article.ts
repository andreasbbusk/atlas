import type { Look } from './reader.ts'

// What there is to read about Perseverance, for those who want to. `[words](part)` turns the camera to
// a part of the rover, `[words](https://…)` leads to the source, and `## ` starts a new heading.

const JPL = 'https://www.jpl.nasa.gov/news'
const NASA = 'https://science.nasa.gov'

export const versions = {
  Default: [
    `Perseverance landed on Mars in February 2021. It weighs a tonne, runs on [the heat of plutonium](power) and does [most of the driving](wheels) itself.`,
    `In July 2024 it stopped at [a rock](rock) about the size of a coffee table, covered in small dark-rimmed spots. On Earth, microbes can leave spots like these. So can plain chemistry.`,
    `So it reached out with [its arm](arm) and drilled a sample. It is one of the best clues we have to life beyond Earth. It is also still on Mars.`,
  ],
  Long: [
    `On 18 February 2021, a robot the size of a car landed itself on Mars. It had to. The landing took seven minutes, and the radio signal took eleven to reach Earth. By the time anyone heard that it had started, it was over.`,
    `The robot is called Perseverance. It came to a crater that used to be a lake, to look for signs that something once lived there.`,
    `## A geologist on wheels`,
    `Start with [the head](head). It has cameras for eyes, and a laser that can study a spot [the size of a pencil point](${NASA}/mission/mars-2020-perseverance/science-instruments/) from seven metres away. The laser turns a speck of rock to vapour, and the light of the flash shows what the rock is made of. A microphone listens to every pop.`,
    `[The arm](arm) does the close work. At the end of it sits a drill that cuts out pieces of rock the size of a stick of chalk.`,
    `[The wheels](wheels) are half a metre across and [made of aluminium](${NASA}/mission/mars-2020-perseverance/rover-components/). There is no air in them. Nobody is coming to fix a puncture.`,
    `And there are no solar panels. [The canister at the back](power) holds 4.8 kilograms of plutonium dioxide, which stays hot for decades. At launch it made about 110 watts. That is one bright, old-fashioned light bulb, and it keeps the whole rover going.`,
    `## Nobody has a joystick`,
    `The signal is too slow for that. People on Earth choose where to go, and the rover finds its own way around the rocks. It has done [more than 90% of its driving](${JPL}/nasas-perseverance-sets-off-world-record-for-total-distance-driven/) like this. The rovers before it, Spirit and Opportunity, managed about 5%.`,
    `In October 2026 it passed 45.16 kilometres, the longest drive on another world. Opportunity had needed 14 years to set that record. Perseverance took less than six.`,
    `## The rock`,
    `In July 2024 it was in a dry river valley, 400 metres wide, when it came upon [Cheyava Falls](rock). That is the name of the rock. It is a metre long, and the team called its marks leopard spots.`,
    `The spots hold [two minerals](${JPL}/nasa-says-mars-rover-discovered-potential-biosignature-last-year/), vivianite and greigite. On Earth, the first turns up in peat bogs and around things that are rotting. Some microbes make the second.`,
    `That is exciting. It is not proof. Both minerals can also form without any life at all, usually with heat or acid. The rock shows no sign of either, but nobody can rule it out. So NASA calls it a potential biosignature, which is a careful way of saying maybe.`,
    `## Still there`,
    `The rover drilled a piece out of the rock and sealed it in a tube. To know more, we would have to hold it in a laboratory on Earth. There was a plan to fetch it. In January 2026 the US Congress [chose not to pay for it](https://www.theregister.com/2026/01/16/nasa_science_budget/), and no new mission has taken its place.`,
    `The rover is getting older, too. On 30 October 2026 its main radio stopped answering. After about [100 seconds of silence](${NASA}/blogs/mars/2026/11/19/nasas-perseverance-odyssey-teams-investigate-technical-issues/) it switched to the spare, stopped work and waited for help. In December it [went back to work](${NASA}/blogs/mars/2026/12/11/nasas-perseverance-returns-to-normal-radio-operations/).`,
    `It still has the tube on board. The answer may already be in there. Somebody just has to go and get it.`,
  ],
}
export type Version = keyof typeof versions

type Piece = { text: string; look?: Look; link?: string }
// Every other piece is plain text. The two between are a word and where it leads.
export function pieces(paragraph: string): Piece[] {
  const parts = paragraph.split(/\[([^\]]+)\]\(([^)]+)\)/)
  return parts.flatMap((text, k): Piece[] => {
    if (k % 3 === 0) return text ? [{ text }] : []
    if (k % 3 === 2) return []
    const to = parts[k + 1]!
    return [to.startsWith('https:') ? { text, link: to } : { text, look: to as Look }]
  })
}
