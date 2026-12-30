from __future__ import annotations

import heapq
import time
from collections import deque
#(-1,0)-> up
#(1,0)-> down
#(0,-1)-> left
#(0,1)-> right
DIRECTIONS = [(-1, 0), (1, 0), (0, -1), (0, 1)] #static coordinates (list of tuples)


def cell_cost(cell_type: str, rough_cost: int) -> float: #return type of the function (Return Type Annotation)
    if cell_type == "rough":
        return rough_cost
    if cell_type == "empty":
        return 1
    return float("inf")

# payload -> data that we got from GUI
def run_search(payload: dict, algorithm: str) -> dict:
    grid = payload.get("grid")
    rows = int(payload.get("rows", len(grid) if grid else 0))
    cols = int(payload.get("cols", len(grid[0]) if grid else 0))
    start = payload.get("start", {})
    goal = payload.get("goal", {})
    rough_cost = payload.get("roughCost", 5)
    try:
        if   rough_cost  is None or str( rough_cost ).strip() == "":
            numeric_rough_cost = 5
        else:
            numeric_rough_cost = float(  rough_cost )

    except (TypeError, ValueError):
        raise ValueError("Invalid rough cost.")
        

   # Get start and goal coordinates
    sr = int(start["r"])
    sc = int(start["c"])

    gr = int(goal["r"])
    gc = int(goal["c"])


# Check algorithm name
    if algorithm not in ["bfs", "dfs", "astar", "idastar"]:
        raise ValueError("Unknown algorithm.")


# Check grid dimensions
    if not isinstance(grid, list) or len(grid) != rows:
        raise ValueError("Invalid grid dimensions.")

    for row in grid:
        if not isinstance(row, list) or len(row) != cols:
            raise ValueError("Invalid grid dimensions.")


# Check start and goal boundaries
    if not (0 <= sr < rows and 0 <= sc < cols):
        raise ValueError("Start is outside the grid.")

    if not (0 <= gr < rows and 0 <= gc < cols):
        raise ValueError("Goal is outside the grid.")
# Function to formate the coordinates(tuples)to string to be used as key in dictionaries
    def key(pos):
        return f"{pos[0]},{pos[1]}"

    def valid(r, c):
        return 0 <= r < rows and 0 <= c < cols and cell_cost(grid[r][c], rough_cost) != float("inf")
# multiplied by the minimum movement cost to achieve admissiblity and optimality 
    def heuristic(r, c):
        return (abs(r - gr) + abs(c - gc)) * min(1, rough_cost)

    began = time.perf_counter()
    visited = set()
    parent = {}
    g_score = {key((sr, sc)): 0}
    f_score = {key((sr, sc)): heuristic(sr, sc)}
    explored = []
    max_frontier = 1
    peak_memory_nodes = 1
    found_path = []

    if algorithm == "bfs":
        frontier = deque([(sr, sc)])
        visited.add(key((sr, sc)))
        while frontier:
            max_frontier = max(max_frontier, len(frontier))
            peak_memory_nodes = max(peak_memory_nodes, len(frontier) + len(visited))
            r, c = frontier.popleft()
            explored.append({"r": r, "c": c})
            if (r, c) == (gr, gc):
                break
            for dr, dc in DIRECTIONS:
                nr, nc = r + dr, c + dc
                nk = key((nr, nc))
                if valid(nr, nc) and nk not in visited:
                    visited.add(nk)
                    parent[nk] = {"r": r, "c": c}
                    frontier.append((nr, nc))

    elif algorithm == "dfs":
    # Initialize the stack with start position
        stack = deque([(sr, sc)])
    # Mark start as visited
        visited.add(key((sr, sc)))
        while stack:
        # Update memory statistics
            max_frontier = max(max_frontier, len(stack))
            peak_memory_nodes = max(peak_memory_nodes, len(stack) + len(visited))
        # Get the last added node (LIFO)
            r, c = stack.pop()
            current_key = key((r, c))
        # Save explored node
            explored.append({"r": r, "c": c})
        # Check if goal is reached
            if (r, c) == (gr, gc):
                break
        # Explore four directions
            for dr, dc in reversed(DIRECTIONS):
                nr, nc = r + dr, c + dc
                nk = key((nr, nc))
            # Check if neighbor is valid and not visited
                if valid(nr, nc) and nk not in visited:
                    visited.add(nk)
                # Save parent
                    parent[nk] = {"r": r, "c": c}
                # Add neighbor to stack
                    stack.append((nr, nc))

    elif algorithm == "astar":
        # counter for priority if the same h 
        counter = 0
        #g(start)=0 so pass only h frontier is a pq
        frontier = [(heuristic(sr, sc), counter, sr, sc)]
        while frontier:
            max_frontier = max(max_frontier, len(frontier))
            peak_memory_nodes = max(peak_memory_nodes, len(frontier) + len(visited))
            _, _, r, c = heapq.heappop(frontier)
            current_key = key((r, c))
            if current_key in visited:
                continue
            visited.add(current_key)
            explored.append({"r": r, "c": c})
            if (r, c) == (gr, gc):
                break
            for dr, dc in DIRECTIONS:
                nr, nc = r + dr, c + dc
                if not valid(nr, nc):
                    continue
                nk = key((nr, nc))
                tentative_g = g_score[current_key] + cell_cost(grid[nr][nc], rough_cost)
                # if node is visited for the first time cost is 00 so the cost is stored
                if tentative_g < g_score.get(nk, float("inf")):
                    parent[nk] = {"r": r, "c": c}
                    g_score[nk] = tentative_g
                    f_score[nk] = tentative_g + heuristic(nr, nc)
                    counter += 1
                    heapq.heappush(frontier, (f_score[nk], counter, nr, nc))

    else:  # IDA*: iterative deepening over the admissible f = g + h bound.
        threshold = heuristic(sr, sc)
        start_pos = (sr, sc)
        while True:
            next_threshold = float("inf")
            # for every iteration 
            best_g = {key(start_pos): 0}
            parent = {}
            active_path = []
            iteration_path = []

            def depth_limited(pos, g_cost, path_set):
                nonlocal next_threshold, max_frontier, peak_memory_nodes, iteration_path
                r, c = pos
                current_key = key(pos)
                f_value = g_cost + heuristic(r, c)
                if f_value > threshold:
                    next_threshold = min(next_threshold, f_value)
                    return False
                active_path.append(pos)
                explored.append({"r": r, "c": c})
                depth = len(active_path)
                max_frontier = max(max_frontier, depth)
                peak_memory_nodes = max(peak_memory_nodes, len(best_g) + depth)
                # for all iterations in algorithem 
                g_score[current_key] = min(g_score.get(current_key, float("inf")), g_cost)
                f_score[current_key] = g_score[current_key] + heuristic(r, c)
                if pos == (gr, gc):
                    iteration_path = active_path.copy()
                    return True
                for dr, dc in DIRECTIONS:
                    nr, nc = r + dr, c + dc
                    if not valid(nr, nc):
                        continue
                    nxt = (nr, nc)
                    nk = key(nxt)
                    # path_set equivalent for visited
                    if nk in path_set:
                        continue
                    new_g = g_cost + cell_cost(grid[nr][nc], rough_cost)
                    if new_g >= best_g.get(nk, float("inf")):
                        continue
                    best_g[nk] = new_g
                    if nk not in parent:
                        parent[nk] = {"r": r, "c": c}
                    path_set.add(nk)
                    if depth_limited(nxt, new_g, path_set):
                        return True
                    path_set.remove(nk)
                active_path.pop()
                return False

            if depth_limited(start_pos, 0, {key(start_pos)}):
                found_path = [{"r": r, "c": c} for r, c in iteration_path]
                # Keep the displayed IDA* tree acyclic: each state keeps its first
                # discovery parent in this threshold iteration.
                break
            if next_threshold == float("inf"):
                break
            threshold = next_threshold

    if not found_path:
        goal_key = key((gr, gc))
        if goal_key in parent or (sr, sc) == (gr, gc):
            current = (gr, gc)
            while True:
                found_path.insert(0, {"r": current[0], "c": current[1]})
                previous = parent.get(key(current))
                if previous is None:
                    break
                current = (previous["r"], previous["c"])

    total_cost = 0
    if found_path:
        total_cost = sum(cell_cost(grid[p["r"]][p["c"]], rough_cost) for p in found_path[1:])

    elapsed_ms = (time.perf_counter() - began) * 1000
    memory_kb = peak_memory_nodes * 64 / 1024
    return {
        "found": bool(found_path), "path": found_path, "totalCost": total_cost,
        "exploredOrder": explored, "expanded": len(explored),
        "time": f"{elapsed_ms:.2f}", "maxFrontier": max_frontier,
        "peakMemoryNodes": peak_memory_nodes, "memoryKB": f"{memory_kb:.2f}",
        "parent": parent, "gScore": g_score, "fScore": f_score, "type": algorithm,
    }
