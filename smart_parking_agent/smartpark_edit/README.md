# Smart Parking Agent — Python Search Backend

The Smart Parking Agent uses Flask and Python to run four search algorithms: BFS, DFS, weighted A*, and IDA*. The browser interface handles grid editing, result presentation, animation, search-tree visualization, and performance comparison.

## Run locally

1. Install Python 3.10 or newer.
2. Open a terminal in this project folder.
3. Create/activate a virtual environment (recommended).
4. Install dependencies:

   ```bash
   python -m pip install -r requirements.txt
   ```

5. Start the server:

   ```bash
   python app.py
   ```

6. The app automatically opens in your default browser at http://127.0.0.1:5000. No need to copy the host link manually.

## Project layout

- `app.py` — Flask routes (`/`, `/api/search`, `/api/compare`)
- `search_algorithms.py` — BFS, DFS, weighted A*, and IDA* implementations
- `templates/index.html` — interface markup
- `static/css/style.css` — interface styling and search-tree layout
- `static/js/app.js` — grid interaction, API requests, animation, tree and comparison rendering

## Algorithms and comparison

- **BFS** explores level by level and finds a path with the fewest steps; it does not minimize weighted terrain cost.
- **DFS** explores a branch deeply before backtracking. It is complete on this finite grid but does not guarantee an optimal path.
- **A*** uses path cost plus an admissible Manhattan heuristic to find a minimum-cost route.
- **IDA*** applies iterative deepening to the same admissible f-cost bound and finds a minimum-cost route using a depth-first active search frontier.
- **Compare All** runs all four algorithms and displays their results in the Performance Analysis section (03).

## Search tree

Running an algorithm does not automatically open the search-tree screen. After a run, select **View Search Tree** to open it. The tree is revealed step by step; the viewport follows the newest/deepest level as the tree grows. Zoom in/out re-centers the drawing. The Search Tree section is numbered 04.

## Rough-terrain cost

The **Rough cost** field accepts positive integers only (minimum `1`, step `1`). Empty cells cost `1`; obstacles are blocked. If the field is left empty, the rough-terrain cost defaults to `5`. The selected value is used for single-algorithm runs and Compare All.
