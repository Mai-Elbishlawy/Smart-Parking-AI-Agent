# Smart Parking AI Agent 🚗

An interactive AI-powered parking pathfinding system that applies different search algorithms to find and compare optimal paths in a grid-based parking environment.

The system allows users to customize the parking grid, define starting and destination positions, add obstacles, and assign different movement costs to simulate real-world parking conditions.

---

## 📌 Application Preview

### 1. Main Interface
![Main Interface](images/main-interface.jpeg)

### 2. Path Visualization
![Path Visualization](images/path-visualization.jpeg)

### 3. Algorithm Comparison
![Algorithm Comparison](images/algorithm-comparison.jpeg)

### 4. Search Tree Visualization
![Search Tree](images/search-tree.jpeg)

### 5. Algorithm Path
![Algorithm Path](images/algorithm-path.jpeg)

---

## ✨ Key Features

- **Interactive Grid Environment:** Create and customize a parking environment using a grid-based interface.
- **Obstacle Management:** Add obstacles to represent blocked parking areas and restricted paths.
- **Weighted Movement Costs:** Assign different costs to grid cells to simulate varying movement conditions.
- **Multiple Search Algorithms:** Run and compare four AI search strategies.
- **Path Visualization:** Display the paths explored and selected by each algorithm.
- **Search Tree Visualization:** Explore the search process through a visual representation of the search tree.
- **Performance Comparison:** Compare algorithm results based on path cost, search efficiency, and memory usage.

---

## 🧠 Implemented AI Search Algorithms

The project implements four fundamental AI search algorithms:

| Algorithm | Description |
|---|---|
| **BFS** (Breadth-First Search) | Explores the search space level by level to find the shortest path in terms of number of steps when movement costs are equal. |
| **DFS** (Depth-First Search) | Explores one branch as deeply as possible before backtracking. |
| **A\*** (A-Star Search) | Uses actual path cost and a heuristic function to find an efficient path toward the goal. |
| **IDA\*** (Iterative Deepening A-Star) | Combines heuristic-guided search with iterative deepening to reduce memory consumption. |

---

## 🛠️ Technologies & Tools

- **Python:** Core logic and implementation of AI search algorithms.
- **Flask:** Backend development and application integration.
- **HTML5:** Structure of the web interface.
- **CSS3:** Interface styling and layout.
- **JavaScript:** Frontend interactions and dynamic grid controls.
- **AI-Assisted Development:** Used to support the development and refinement of the graphical user interface (GUI).

---

## ⚙️ Installation & Setup

Follow these steps to run the project locally:

**1. Clone the repository**

```bash
git clone <repository-url>
```

**2. Navigate to the project directory**

```bash
cd Smart-Parking-AI-Agent
```

**3. Install the required dependencies**

```bash
pip install flask
```

**4. Run the application**

```bash
python app.py
```

**5. Open the application**

Open the local URL displayed in your terminal in any web browser.

---

## 🎯 Project Objective

The main objective of this project is to demonstrate how Artificial Intelligence search algorithms can be applied to real-world pathfinding problems.

By simulating a smart parking environment, the project provides a practical comparison of different search strategies and highlights their differences in:

- Pathfinding and solution quality.
- Path cost and movement efficiency.
- Search space exploration.
- Time and memory performance.

---

**Developed as an Artificial Intelligence Course Project.**
