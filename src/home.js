// Home page scenes. Each one is loaded only when it is about to be needed.
import { startHero } from "./hero.js"
import { startStory } from "./story.js"
import { startExtras } from "./extras.js"
import "./demo.js"

startHero(document.querySelector("[data-hero]"))
startStory(document.querySelector("[data-story]"))
startExtras()
