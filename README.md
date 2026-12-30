# Smart Parking AI Agent

## Overview
Smart Parking AI Agent is an interactive parking pathfinding system that uses AI search algorithms to find and compare parking paths in a grid-based environment. Users can define starting and goal positions, add obstacles, and assign different movement costs to simulate real-world parking conditions.

## Application Preview 

### Main Interface
![Main Interface](images/main-interface.jpeg)

### Path Visualization
![Path Visualization](images/path-visualization.jpeg)

### Algorithm Comparison
![Algorithm Comparison](images/algorithm-comparison.jpeg)

### Search Tree
![Algorithm Comparison](images/search-tree.jpeg)

### Algorithm Path
![Algorithm Comparison](images/algorithm-path.jpeg)


## Features
- Interactive grid-based parking environment.
- Support for obstacles and weighted paths.
- Implementation of multiple AI search algorithms.
- Visualization of search paths.
- Comparison of different search algorithms.
- Display of path cost and search results.
- Interactive controls for editing the parking grid.

## Search Algorithms
The project implements four AI search algorithms:

- **BFS (Breadth-First Search):** Explores nodes level by level.
- **DFS (Depth-First Search):** Explores one path deeply before backtracking.
- **A* Search:** Uses path cost and a heuristic to find an efficient path.
- **IDA* (Iterative Deepening A*):** Combines heuristic search with iterative deepening while reducing memory usage.

## Technologies & Development
- **Python:** Implementation of search algorithms and core logic.
- **Flask:** Backend and application integration.
- **HTML, CSS, and JavaScript:** Frontend development.
- **AI-assisted Vibe Coding:** Used in developing the graphical user interface (GUI).

## How to Run

1. Clone the repository:

   ```bash
   git clone <repository-url>
   ```

2. Navigate to the project directory:

   ```bash
   cd Smart-Parking-AI-Agent
   ```

3. Install the required dependency:

   ```bash
   pip install flask
   ```

4. Run the application:

   ```bash
   python app.py
   ```

5. Open the local URL displayed in the terminal in your browser.

## Project Goal
The project aims to demonstrate the application of AI search algorithms in a smart parking environment and explore the differences between various search strategies in terms of pathfinding, cost, and efficiency.

---

**Developed as an Artificial Intelligence Course Project.**
