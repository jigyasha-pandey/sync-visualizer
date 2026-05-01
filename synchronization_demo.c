/*
 * ============================================================
 *  Thread Synchronization Visualizer — synchronization_demo.c
 *  OS Subject Project | Beginner-Friendly Demonstration
 * ============================================================
 *
 *  This file demonstrates three classic synchronization
 *  mechanisms used in Operating Systems:
 *
 *    1. Mutex     – mutual exclusion, one thread at a time
 *    2. Semaphore – counting semaphore, N threads at a time
 *    3. Monitor   – producer–consumer with condition variables
 *
 *  Compile (Linux / OnlineGDB / Replit):
 *    gcc synchronization_demo.c -o sync_demo -lpthread
 *  Run:
 *    ./sync_demo
 *
 *  If pthread is unavailable, a pure-C simulation version
 *  using simple sequential logic is also included below each
 *  section so you can still study the concepts.
 * ============================================================
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>   /* sleep() */

/* ── Try to include POSIX thread / semaphore headers ─────── */
#ifdef __linux__
  #include <pthread.h>
  #include <semaphore.h>
  #define HAS_PTHREAD 1
#else
  #define HAS_PTHREAD 0
#endif

/* =========================================================
 *  SECTION 1 – MUTEX DEMONSTRATION
 *  -------------------------------------------------
 *  A mutex (mutual exclusion lock) allows ONLY ONE thread
 *  to enter the critical section at a time.
 *  Every other thread that tries to enter must WAIT until
 *  the current owner releases (unlocks) the mutex.
 * ========================================================= */

#if HAS_PTHREAD

/* Shared counter – represents the critical section resource */
int shared_counter = 0;
pthread_mutex_t mutex_lock;          /* Declare the mutex */

/* Thread function for Mutex demo */
void *mutex_thread_func(void *arg) {
    int thread_id = *(int *)arg;

    printf("[MUTEX] Thread %d: trying to acquire lock...\n", thread_id);

    pthread_mutex_lock(&mutex_lock);  /* LOCK – enter critical section */
    printf("[MUTEX] Thread %d: lock ACQUIRED  ✔  (critical section)\n", thread_id);

    /* Simulate work inside the critical section */
    shared_counter++;
    printf("[MUTEX] Thread %d: shared_counter = %d\n", thread_id, shared_counter);
    sleep(1);                         /* work takes 1 second */

    printf("[MUTEX] Thread %d: lock RELEASED  ✔\n\n", thread_id);
    pthread_mutex_unlock(&mutex_lock); /* UNLOCK – leave critical section */

    return NULL;
}

void run_mutex_demo(void) {
    printf("╔══════════════════════════════════════╗\n");
    printf("║        MUTEX DEMONSTRATION           ║\n");
    printf("╚══════════════════════════════════════╝\n\n");

    #define MUTEX_THREADS 4
    pthread_t threads[MUTEX_THREADS];
    int ids[MUTEX_THREADS];

    pthread_mutex_init(&mutex_lock, NULL);  /* Initialise the mutex */

    for (int i = 0; i < MUTEX_THREADS; i++) {
        ids[i] = i + 1;
        pthread_create(&threads[i], NULL, mutex_thread_func, &ids[i]);
    }
    for (int i = 0; i < MUTEX_THREADS; i++) {
        pthread_join(threads[i], NULL);
    }

    pthread_mutex_destroy(&mutex_lock);
    printf("==> Mutex demo complete. Final counter = %d\n\n", shared_counter);
}

#else  /* ── Pure-C sequential simulation (no pthread) ────── */

void run_mutex_demo(void) {
    printf("╔══════════════════════════════════════╗\n");
    printf("║   MUTEX SIMULATION (Sequential)      ║\n");
    printf("╚══════════════════════════════════════╝\n\n");

    int is_locked = 0;    /* 0 = free, 1 = locked */
    int counter   = 0;

    for (int t = 1; t <= 4; t++) {
        printf("[MUTEX] Thread %d: wants to enter critical section\n", t);

        /* Only enter if lock is free */
        if (!is_locked) {
            is_locked = 1;            /* acquire lock */
            printf("[MUTEX] Thread %d: ACQUIRED lock ✔\n", t);
            counter++;
            printf("[MUTEX] Thread %d: counter = %d\n", t, counter);
            is_locked = 0;            /* release lock */
            printf("[MUTEX] Thread %d: RELEASED lock ✔\n\n", t);
        } else {
            printf("[MUTEX] Thread %d: WAITING (lock busy)\n\n", t);
        }
    }
    printf("==> Mutex simulation complete. Counter = %d\n\n", counter);
}

#endif  /* HAS_PTHREAD */


/* =========================================================
 *  SECTION 2 – SEMAPHORE DEMONSTRATION
 *  -------------------------------------------------
 *  A semaphore is a counter that controls access to a
 *  resource pool. Here the semaphore value = 2, meaning
 *  UP TO TWO threads can be inside the critical section
 *  simultaneously.
 *  sem_wait() decrements the counter (enter).
 *  sem_post() increments the counter (exit).
 * ========================================================= */

#if HAS_PTHREAD

sem_t semaphore;     /* Semaphore with initial value 2 */

void *semaphore_thread_func(void *arg) {
    int thread_id = *(int *)arg;

    printf("[SEMAPHORE] Thread %d: waiting for semaphore...\n", thread_id);
    sem_wait(&semaphore);   /* decrement – blocks if value == 0 */

    printf("[SEMAPHORE] Thread %d: ENTERED resource (semaphore acquired) ✔\n", thread_id);
    sleep(2);               /* simulate resource usage */

    printf("[SEMAPHORE] Thread %d: LEAVING resource (semaphore released) ✔\n\n", thread_id);
    sem_post(&semaphore);   /* increment – wake a waiting thread */

    return NULL;
}

void run_semaphore_demo(void) {
    printf("╔══════════════════════════════════════╗\n");
    printf("║      SEMAPHORE DEMONSTRATION         ║\n");
    printf("║     (Initial value = 2)              ║\n");
    printf("╚══════════════════════════════════════╝\n\n");

    #define SEM_THREADS 4
    pthread_t threads[SEM_THREADS];
    int ids[SEM_THREADS];

    sem_init(&semaphore, 0, 2);   /* value = 2: 2 threads allowed at once */

    for (int i = 0; i < SEM_THREADS; i++) {
        ids[i] = i + 1;
        pthread_create(&threads[i], NULL, semaphore_thread_func, &ids[i]);
    }
    for (int i = 0; i < SEM_THREADS; i++) {
        pthread_join(threads[i], NULL);
    }

    sem_destroy(&semaphore);
    printf("==> Semaphore demo complete.\n\n");
}

#else  /* ── Pure-C sequential simulation ─────────────────── */

void run_semaphore_demo(void) {
    printf("╔══════════════════════════════════════╗\n");
    printf("║  SEMAPHORE SIMULATION (Sequential)   ║\n");
    printf("║     (Initial value = 2)              ║\n");
    printf("╚══════════════════════════════════════╝\n\n");

    int sem_value    = 2;   /* semaphore counter */
    int active_count = 0;   /* threads currently inside */

    for (int t = 1; t <= 4; t++) {
        printf("[SEMAPHORE] Thread %d: sem_value = %d\n", t, sem_value);

        if (sem_value > 0) {
            sem_value--;              /* sem_wait: decrement */
            active_count++;
            printf("[SEMAPHORE] Thread %d: ENTERED  ✔  (active=%d)\n", t, active_count);
            active_count--;
            sem_value++;              /* sem_post: increment */
            printf("[SEMAPHORE] Thread %d: EXITED   ✔  (sem_value back to %d)\n\n", t, sem_value);
        } else {
            printf("[SEMAPHORE] Thread %d: WAITING (sem_value == 0)\n\n", t);
        }
    }
    printf("==> Semaphore simulation complete.\n\n");
}

#endif  /* HAS_PTHREAD */


/* =========================================================
 *  SECTION 3 – MONITOR / PRODUCER-CONSUMER DEMONSTRATION
 *  -------------------------------------------------
 *  A Monitor bundles data + synchronisation together.
 *  Classic Producer–Consumer problem:
 *    • Producer adds items to a bounded buffer.
 *    • Consumer removes items from the buffer.
 *    • Producer WAITS if the buffer is FULL.
 *    • Consumer WAITS if the buffer is EMPTY.
 *  Condition variables (pthread_cond_t) signal these events.
 * ========================================================= */

#define BUFFER_SIZE 3   /* maximum items the buffer can hold */

#if HAS_PTHREAD

int buffer[BUFFER_SIZE];
int buf_count = 0;       /* current number of items in buffer */
int buf_in    = 0;       /* index where producer inserts */
int buf_out   = 0;       /* index where consumer removes */

pthread_mutex_t monitor_mutex;
pthread_cond_t  not_full;   /* signalled when buffer is not full  */
pthread_cond_t  not_empty;  /* signalled when buffer is not empty */

void *producer_func(void *arg) {
    int id    = *(int *)arg;
    int items = 3;  /* each producer creates 3 items */

    for (int i = 0; i < items; i++) {
        int item = id * 10 + i;   /* unique item value */

        pthread_mutex_lock(&monitor_mutex);

        /* Wait while buffer is full */
        while (buf_count == BUFFER_SIZE) {
            printf("[MONITOR] Producer %d: buffer FULL – waiting...\n", id);
            pthread_cond_wait(&not_full, &monitor_mutex);
        }

        buffer[buf_in] = item;
        buf_in         = (buf_in + 1) % BUFFER_SIZE;
        buf_count++;
        printf("[MONITOR] Producer %d: PRODUCED item %d  (buf_count=%d) ✔\n",
               id, item, buf_count);

        pthread_cond_signal(&not_empty);   /* wake a waiting consumer */
        pthread_mutex_unlock(&monitor_mutex);
        sleep(1);
    }
    return NULL;
}

void *consumer_func(void *arg) {
    int id    = *(int *)arg;
    int items = 3;  /* each consumer eats 3 items */

    for (int i = 0; i < items; i++) {
        pthread_mutex_lock(&monitor_mutex);

        /* Wait while buffer is empty */
        while (buf_count == 0) {
            printf("[MONITOR] Consumer %d: buffer EMPTY – waiting...\n", id);
            pthread_cond_wait(&not_empty, &monitor_mutex);
        }

        int item  = buffer[buf_out];
        buf_out   = (buf_out + 1) % BUFFER_SIZE;
        buf_count--;
        printf("[MONITOR] Consumer %d: CONSUMED item %d  (buf_count=%d) ✔\n",
               id, item, buf_count);

        pthread_cond_signal(&not_full);    /* wake a waiting producer */
        pthread_mutex_unlock(&monitor_mutex);
        sleep(2);
    }
    return NULL;
}

void run_monitor_demo(void) {
    printf("╔══════════════════════════════════════╗\n");
    printf("║  MONITOR / PRODUCER-CONSUMER DEMO    ║\n");
    printf("║   Buffer size = %d                    ║\n", BUFFER_SIZE);
    printf("╚══════════════════════════════════════╝\n\n");

    pthread_t prod[2], cons[2];
    int pids[2] = {1, 2};
    int cids[2] = {1, 2};

    pthread_mutex_init(&monitor_mutex, NULL);
    pthread_cond_init(&not_full,  NULL);
    pthread_cond_init(&not_empty, NULL);

    pthread_create(&prod[0], NULL, producer_func, &pids[0]);
    pthread_create(&prod[1], NULL, producer_func, &pids[1]);
    pthread_create(&cons[0], NULL, consumer_func, &cids[0]);
    pthread_create(&cons[1], NULL, consumer_func, &cids[1]);

    for (int i = 0; i < 2; i++) pthread_join(prod[i], NULL);
    for (int i = 0; i < 2; i++) pthread_join(cons[i], NULL);

    pthread_mutex_destroy(&monitor_mutex);
    pthread_cond_destroy(&not_full);
    pthread_cond_destroy(&not_empty);
    printf("==> Monitor demo complete.\n\n");
}

#else  /* ── Pure-C sequential simulation ─────────────────── */

void run_monitor_demo(void) {
    printf("╔══════════════════════════════════════╗\n");
    printf("║  MONITOR SIMULATION (Sequential)     ║\n");
    printf("║   Buffer size = %d                    ║\n", BUFFER_SIZE);
    printf("╚══════════════════════════════════════╝\n\n");

    int buffer[BUFFER_SIZE];
    int buf_count = 0;

    /* Simulate 4 produce operations and 4 consume operations */
    for (int step = 1; step <= 8; step++) {
        if (step % 2 == 1) {    /* odd steps → produce */
            int item = step * 10;
            if (buf_count < BUFFER_SIZE) {
                buffer[buf_count++] = item;
                printf("[MONITOR] Producer: PRODUCED item %d  (buf_count=%d) ✔\n",
                       item, buf_count);
            } else {
                printf("[MONITOR] Producer: buffer FULL – would wait...\n");
            }
        } else {                 /* even steps → consume */
            if (buf_count > 0) {
                int item = buffer[--buf_count];
                printf("[MONITOR] Consumer: CONSUMED item %d  (buf_count=%d) ✔\n",
                       item, buf_count);
            } else {
                printf("[MONITOR] Consumer: buffer EMPTY – would wait...\n");
            }
        }
    }
    printf("==> Monitor simulation complete.\n\n");
}

#endif  /* HAS_PTHREAD */


/* =========================================================
 *  MAIN
 * ========================================================= */
int main(void) {
    printf("\n");
    printf("╔══════════════════════════════════════════╗\n");
    printf("║  Thread Synchronization Visualizer — C  ║\n");
    printf("║  OS Subject Project Demonstration        ║\n");
    printf("╚══════════════════════════════════════════╝\n\n");

#if HAS_PTHREAD
    printf(">> pthreads detected: running REAL multi-threaded demos.\n\n");
#else
    printf(">> pthreads not available: running SEQUENTIAL simulation.\n\n");
#endif

    run_mutex_demo();
    run_semaphore_demo();
    run_monitor_demo();

    printf("All demonstrations finished. Open index.html for the\n");
    printf("visual animation of these concepts.\n\n");
    return 0;
}
