"""Several reads in one trip to the database.

The server and the database live far apart, so a page waits for the number of trips, not for the queries.
`read_all` sends independent reads as one statement. `together` runs ordinary functions that take a cursor,
side by side, and sends whatever they ask for at the same moment as one statement. Reads only.
"""
import threading

from psycopg2 import extensions

_shapes = {}
_LIMIT = 400


def _read(cur, sql, params):
    cur.execute(sql, params)
    if len(_shapes) < _LIMIT:
        _shapes[sql] = [(column[0], column[1]) for column in cur.description]
    return [dict(row) for row in cur.fetchall()]


def _value(text, kind, cur):
    # The driver's own reader for the column type, so a value is the same as from a plain query.
    return None if text is None else extensions.string_types.get(kind, extensions.UNICODE)(text, cur)


def read_all(cur, queries):
    """Rows of every (sql, params) pair, in order. All of them are plain reads that do not depend on each other."""
    if isinstance(cur, _Cursor):
        return cur.ask(queries)
    for sql, _ in queries:
        if not sql.lstrip().upper().startswith('SELECT'):
            raise ValueError('Only reads can be sent together.')
    answers = [None] * len(queries)
    known = [index for index, (sql, _) in enumerate(queries) if sql in _shapes]
    # The driver's column readers need the driver's own cursor.
    if len(known) < 2 or not isinstance(cur, extensions.cursor):
        known = []
    for index, (sql, params) in enumerate(queries):
        if index not in known:
            # The first use in this process also learns the names and types of the columns.
            answers[index] = _read(cur, sql, params)
    if known:
        parts = []
        for index in known:
            sql, params = queries[index]
            names = [f'c{place}' for place in range(len(_shapes[sql]))]
            plain = cur.mogrify(sql, params).decode(extensions.encodings[cur.connection.encoding])
            parts.append(f"(SELECT json_agg(json_build_array({','.join(name + '::text' for name in names)})) FROM ({plain}\n) AS q({','.join(names)})) AS r{index}")
        cur.execute('SELECT ' + ','.join(parts))
        found = dict(cur.fetchone())
        for index in known:
            shape = _shapes[queries[index][0]]
            answers[index] = [{name: _value(text, kind, cur) for (name, kind), text in zip(shape, row)} for row in found[f'r{index}'] or []]
    return answers


class _Cursor:
    """Looks like a cursor to one job. A question waits until every other job has asked or finished."""

    def __init__(self, desk):
        self._desk, self._rows = desk, []

    def execute(self, sql, params=None):
        self._rows = self.ask([(sql, params)])[0]

    def ask(self, queries):
        return self._desk.ask(queries)

    def fetchall(self):
        rows, self._rows = self._rows, []
        return rows

    def fetchone(self):
        return self._rows.pop(0) if self._rows else None


class _Desk:
    def __init__(self, count):
        self.turn, self.working, self.asked = threading.Condition(), count, []

    def ask(self, queries):
        question = {'queries': list(queries)}
        with self.turn:
            self.asked.append(question)
            self.working -= 1
            self.turn.notify_all()
            while 'rows' not in question and 'error' not in question:
                self.turn.wait()
        if 'error' in question:
            raise question['error']
        return question['rows']

    def left(self):
        with self.turn:
            self.working -= 1
            self.turn.notify_all()

    def serve(self, cur):
        while True:
            with self.turn:
                while self.working:
                    self.turn.wait()
                asked, self.asked = self.asked, []
            if not asked:
                return
            try:
                rows, error = iter(read_all(cur, [query for question in asked for query in question['queries']])), None
            except Exception as problem:
                rows, error = None, problem
            with self.turn:
                for question in asked:
                    if error:
                        question['error'] = error
                    else:
                        question['rows'] = [next(rows) for _ in question['queries']]
                self.working += len(asked)
                self.turn.notify_all()


def together(cur, *jobs):
    """Run every job(cursor) at once and return their results in order. The first failure is raised here."""
    desk, results, errors = _Desk(len(jobs)), [None] * len(jobs), [None] * len(jobs)

    def work(place, job):
        try:
            results[place] = job(_Cursor(desk))
        except BaseException as problem:
            errors[place] = problem
        finally:
            desk.left()

    threads = [threading.Thread(target=work, args=pair, daemon=True) for pair in enumerate(jobs)]
    for thread in threads:
        thread.start()
    desk.serve(cur)
    for thread in threads:
        thread.join()
    for problem in errors:
        if problem:
            raise problem
    return results
