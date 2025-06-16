# Perceptron Mark 1 Simulator (1959)

![Screen Shot](docs/assets/screenshots/2025-05-28_13-59-36_screenshot.png)

This project is an interactive simulator for the Perceptron Mark 1, a pioneering machine in the field of artificial intelligence, developed by Frank Rosenblatt in 1959. This simulator aims to provide a visual and educational experience of how the Perceptron learns and classifies patterns.

## Features

* Visual simulation of the Perceptron Mark 1 architecture.
* Interactive controls to input patterns and observe the learning process.
* Display of S-units (Sensory units), A-units (Association units), and R-units (Response units).
* Visualization of weights and connections between units.
* Demonstrations of linear separability, including examples like the XOR problem.
* Exploration of connection strengths and their impact on learning.

## Tech Stack

* **Framework**: React 18+
* **Language**: TypeScript
* **Build Tool**: Vite
* **Package Manager**: pnpw
* **Styling**: TailwindCSS
* **3D Graphics**: Three.js (for potential advanced visualizations)

## Getting Started

Follow these instructions to get a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

* Node.js (LTS version recommended)
* pnpm (Package manager)

### Installation

1. Clone the repository:

    ```bash
    git clone https://github.com/idears-org/perceptron-simulator
    cd perceptron-simulator
    ```

2. Install dependencies using pnpm:

    ```bash
    pnpm install
    ```

### Running Locally

To start the development server:

```bash
pnpm dev
```

This will typically open the application in your default web browser at `http://localhost:5173` (or another port if 5173 is in use).

## Available Scripts

In the project directory, you can run the following commands:

* `pnpm dev`: Runs the app in development mode.
* `pnpm build`: Builds the app for production to the `dist` folder.
* `pnpm preview`: Serves the production build locally for testing.

## Project Structure

The project follows a component-based architecture. Key components include:

* `SUnitGrid.tsx`: Displays the grid of Sensory units.
* `AUnitDisplay.tsx`: Displays the Association units.
* `RUnitDisplay.tsx`: Displays the Response units.
* `ConnectionExplorer.tsx`: Allows exploration of connections and weights.
* `LinearSeparabilityPlot.tsx`: Visualizes linear separability concepts.
* `XORPlot.tsx`: Specifically demonstrates the XOR problem with Perceptrons.
* `Controls.tsx`: Provides user interface elements to interact with the simulator.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
