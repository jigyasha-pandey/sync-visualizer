# Thread Synchronization Visualizer

> **OS Subject Project** — Visual simulation of Mutex, Semaphore, and Monitor (Producer-Consumer) mechanisms with an animated dark-themed web interface and a beginner-friendly C implementation.

---

## Problem Statement

In a multi-threaded environment, multiple threads may try to access shared resources simultaneously, causing **race conditions** and **data corruption**. Operating Systems solve this with synchronization mechanisms. This project visually demonstrates how **Mutex**, **Semaphore**, and **Monitor** work — helping beginners build an intuitive understanding before reading dry theory.

---

## Features

- 🔒 **Mutex Simulation** — One thread at a time in the critical section
- 🚦 **Semaphore Simulation** — Counting semaphore (value = 2), two concurrent threads
- 🔄 **Monitor Simulation** — Producer-Consumer with a bounded buffer (size = 3)
- 🎨 **Dark professional UI** with animated thread cards, pulsing states, and live execution logs
- ⏭ **Step-by-step mode** — advance one step at a time to study the flow
- 🔁 **Speed control** — 5 speed levels (1× to 5×)
- 💡 **Explanation panel** — short description of each mechanism, auto-updated per tab
- 🌌 **Animated particle background**
- 📄 **C file** with full pthreads implementation **plus** a fallback sequential simulation for environments without pthread support

---

## Technologies Used

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | HTML5, CSS3, Vanilla JavaScript   |
| Fonts      | Google Fonts — Inter, JetBrains Mono |
| OS Logic   | C (POSIX pthreads + semaphore.h)  |
| Simulation | Custom JS step-engine             |

---

## Project Structure

```
osp/
├── index.html               ← Main web interface
├── style.css                ← Dark theme styles
├── script.js                ← Simulation engine (JS)
├── synchronization_demo.c   ← C language OS demo
└── README.md                ← This file
```

---

## How to Run the Frontend

No server or installation required.

1. Open the `osp/` folder.
2. Double-click `index.html` — it opens directly in your browser.
3. Click a tab (**Mutex / Semaphore / Monitor**), then press **Start**.

> **Tip:** Use **Next Step** button to walk through the simulation one event at a time.

---

## How to Run the C File

### Option A — OnlineGDB (Recommended for beginners)

1. Go to [https://www.onlinegdb.com/online_c_compiler](https://www.onlinegdb.com/online_c_compiler)
2. Paste the contents of `synchronization_demo.c`
3. In the top-right, select **C** as language
4. Click **Run**

> OnlineGDB supports pthreads — you will see real multi-threaded output.

### Option B — Replit

1. Go to [https://replit.com](https://replit.com) and create a new **C** repl
2. Paste the code into `main.c`
3. Click **Run**

### Option C — Local Linux / WSL

```bash
gcc synchronization_demo.c -o sync_demo -lpthread
./sync_demo
```

### Option D — Windows (no pthread)

The code automatically falls back to a **sequential simulation** when compiled without pthread support. Use any online C compiler if you are on Windows without WSL.

---

## Concept Explanations

### 🔒 Mutex (Mutual Exclusion)

A mutex is a binary lock. Only one thread can **acquire** the lock and enter the critical section. All other threads **block** until the lock is released.

```
Thread 1 → lock() → [Critical Section] → unlock()
Thread 2 → waiting... → lock() → [Critical Section] → unlock()
```

**Key functions:** `pthread_mutex_lock()`, `pthread_mutex_unlock()`

---

### 🚦 Semaphore (Counting)

A semaphore is an integer counter. When the value is > 0, a thread may enter (`sem_wait` decrements). When the value reaches 0, further threads block. `sem_post` increments the counter and wakes a waiting thread.

```
Semaphore value = 2
Thread 1 → sem_wait() → value=1 → enters
Thread 2 → sem_wait() → value=0 → enters
Thread 3 → sem_wait() → value=0 → BLOCKS
Thread 1 → sem_post() → value=1 → Thread 3 unblocks → enters
```

**Key functions:** `sem_init()`, `sem_wait()`, `sem_post()`, `sem_destroy()`

---

### 🔄 Monitor — Producer-Consumer

A monitor encapsulates shared data and synchronization. The classic Producer-Consumer problem uses a bounded buffer:

- **Producer** adds an item → waits if buffer is **FULL**
- **Consumer** removes an item → waits if buffer is **EMPTY**
- **Condition variables** signal state changes

```
Buffer: [ ] [ ] [ ]   ← size 3
Producer → adds item  → signals "not_empty"
Consumer → takes item → signals "not_full"
```

**Key functions:** `pthread_cond_wait()`, `pthread_cond_signal()`

---

## Viva Questions & Answers

**Q1. What is a race condition?**
> A race condition occurs when two or more threads access shared data concurrently and the result depends on the order of execution, leading to unpredictable behavior.

**Q2. What is a critical section?**
> A critical section is a segment of code that accesses shared resources and must not be executed by more than one thread at the same time.

**Q3. What is the difference between Mutex and Semaphore?**
> A mutex is a binary lock owned by exactly one thread. A semaphore is a counter that can allow multiple threads (counting semaphore). Mutex has ownership; semaphore does not.

**Q4. What is deadlock and how can it occur with mutex?**
> Deadlock occurs when two threads each hold a lock the other needs, and both wait forever. Example: Thread A holds Mutex1 and waits for Mutex2; Thread B holds Mutex2 and waits for Mutex1.

**Q5. What is starvation?**
> Starvation occurs when a thread is perpetually denied access to a resource because other threads keep getting priority.

**Q6. What is a semaphore with value 1 called?**
> A binary semaphore. It behaves similarly to a mutex but without ownership semantics.

**Q7. What are condition variables?**
> Condition variables allow threads to wait for a specific condition to become true. Used with a mutex, `pthread_cond_wait()` atomically releases the lock and puts the thread to sleep.

**Q8. What is the Producer-Consumer problem?**
> A classic synchronization problem where producers generate data into a shared bounded buffer and consumers remove it. Synchronization ensures producers don't overflow the buffer and consumers don't read from an empty one.

**Q9. What does `sem_wait()` do?**
> It atomically decrements the semaphore value. If the value is already 0, the calling thread blocks until another thread calls `sem_post()`.

**Q10. Why is `pthread_mutex_unlock()` important?**
> Failing to unlock a mutex causes all other waiting threads to block forever — a form of deadlock.

---

## Short Presentation Script

> *"Good [morning/afternoon], everyone. Our project is the Thread Synchronization Visualizer, an OS subject project that visually demonstrates how threads safely share resources using three core mechanisms.*
>
> *First — Mutex. It works like a key to a room. Only one thread holds the key at a time. Others wait outside.*
>
> *Second — Semaphore. Imagine a parking lot with 2 spaces. Two cars can park simultaneously. The third must wait until one leaves.*
>
> *Third — Monitor, which we show as a Producer-Consumer system. Producers fill a buffer; consumers empty it. If the buffer is full, producers wait. If it's empty, consumers wait. Condition variables handle the signaling.*
>
> *On the left you see the web interface with animated thread cards showing real-time state changes: idle, waiting, active, blocked, and completed. The central resource box shows lock or buffer status, and the log panel records every event with timestamps.*
>
> *The C file on the right implements the same concepts using POSIX pthreads, semaphores, and condition variables — with beginner-friendly comments throughout.*
>
> *This project helps beginners build a visual, intuitive understanding of concepts that are otherwise hard to grasp from text alone. Thank you."*

---

## Color Legend

| Color  | Meaning                      |
|--------|------------------------------|
| 🔵 Cyan   | Headings, active labels      |
| 🟢 Green  | Completed / Success / Free   |
| 🟡 Yellow | Waiting / Partial            |
| 🔴 Red    | Locked / Blocked / Busy      |
| 🟣 Purple | Thread in critical section   |

---

*Submitted for Operating Systems subject — College project.*
