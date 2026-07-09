(function attachF12026Sessions() {
  const sessionData = {
    1: [
      session("Practice 1", "2026-03-06", "01:30", "02:30"),
      session("Practice 2", "2026-03-06", "05:00", "06:00"),
      session("Practice 3", "2026-03-07", "01:30", "02:30"),
      session("Qualifying", "2026-03-07", "05:00", "06:00"),
      session("Race", "2026-03-08", "04:00"),
    ],
    2: [
      session("Practice 1", "2026-03-13", "03:30", "04:30"),
      session("Sprint Qualifying", "2026-03-13", "07:30", "08:14"),
      session("Sprint", "2026-03-14", "03:00", "04:00"),
      session("Qualifying", "2026-03-14", "07:00", "08:00"),
      session("Race", "2026-03-15", "07:00"),
    ],
    3: [
      session("Practice 1", "2026-03-27", "02:30", "03:30"),
      session("Practice 2", "2026-03-27", "06:00", "07:00"),
      session("Practice 3", "2026-03-28", "02:30", "03:30"),
      session("Qualifying", "2026-03-28", "06:00", "07:00"),
      session("Race", "2026-03-29", "05:00"),
    ],
    4: [
      session("Practice 1", "2026-05-01", "16:00", "17:30"),
      session("Sprint Qualifying", "2026-05-01", "20:30", "21:14"),
      session("Sprint", "2026-05-02", "16:00", "17:00"),
      session("Qualifying", "2026-05-02", "20:00", "21:00"),
      session("Race", "2026-05-03", "17:00"),
    ],
    5: [
      session("Practice 1", "2026-05-22", "16:30", "17:30"),
      session("Sprint Qualifying", "2026-05-22", "20:30", "21:14"),
      session("Sprint", "2026-05-23", "16:00", "17:00"),
      session("Qualifying", "2026-05-23", "20:00", "21:00"),
      session("Race", "2026-05-24", "20:00"),
    ],
    6: [
      session("Practice 1", "2026-06-05", "11:30", "12:30"),
      session("Practice 2", "2026-06-05", "15:00", "16:00"),
      session("Practice 3", "2026-06-06", "10:30", "11:30"),
      session("Qualifying", "2026-06-06", "14:00", "15:00"),
      session("Race", "2026-06-07", "13:00"),
    ],
    7: [
      session("Practice 1", "2026-06-12", "11:30", "12:30"),
      session("Practice 2", "2026-06-12", "15:00", "16:00"),
      session("Practice 3", "2026-06-13", "10:30", "11:30"),
      session("Qualifying", "2026-06-13", "14:00", "15:00"),
      session("Race", "2026-06-14", "13:00"),
    ],
    8: [
      session("Practice 1", "2026-06-26", "11:30", "12:30"),
      session("Practice 2", "2026-06-26", "15:00", "16:00"),
      session("Practice 3", "2026-06-27", "10:30", "11:30"),
      session("Qualifying", "2026-06-27", "14:00", "15:00"),
      session("Race", "2026-06-28", "13:00"),
    ],
    9: [
      session("Practice 1", "2026-07-03", "11:30", "12:30"),
      session("Sprint Qualifying", "2026-07-03", "15:30", "16:14"),
      session("Sprint", "2026-07-04", "11:00", "12:00"),
      session("Qualifying", "2026-07-04", "15:00", "16:00"),
      session("Race", "2026-07-05", "14:00"),
    ],
    10: [
      session("Practice 1", "2026-07-17", "11:30", "12:30"),
      session("Practice 2", "2026-07-17", "15:00", "16:00"),
      session("Practice 3", "2026-07-18", "10:30", "11:30"),
      session("Qualifying", "2026-07-18", "14:00", "15:00"),
      session("Race", "2026-07-19", "13:00"),
    ],
    11: [
      session("Practice 1", "2026-07-24", "11:30", "12:30"),
      session("Practice 2", "2026-07-24", "15:00", "16:00"),
      session("Practice 3", "2026-07-25", "10:30", "11:30"),
      session("Qualifying", "2026-07-25", "14:00", "15:00"),
      session("Race", "2026-07-26", "13:00"),
    ],
    12: [
      session("Practice 1", "2026-08-21", "10:30", "11:30"),
      session("Sprint Qualifying", "2026-08-21", "14:30", "15:14"),
      session("Sprint", "2026-08-22", "10:00", "11:00"),
      session("Qualifying", "2026-08-22", "14:00", "15:00"),
      session("Race", "2026-08-23", "13:00"),
    ],
    13: [
      session("Practice 1", "2026-09-04", "10:30", "11:30"),
      session("Practice 2", "2026-09-04", "14:00", "15:00"),
      session("Practice 3", "2026-09-05", "10:30", "11:30"),
      session("Qualifying", "2026-09-05", "14:00", "15:00"),
      session("Race", "2026-09-06", "13:00"),
    ],
    14: [
      session("Practice 1", "2026-09-11", "11:30", "12:30"),
      session("Practice 2", "2026-09-11", "15:00", "16:00"),
      session("Practice 3", "2026-09-12", "10:30", "11:30"),
      session("Qualifying", "2026-09-12", "14:00", "15:00"),
      session("Race", "2026-09-13", "13:00"),
    ],
    15: [
      session("Practice 1", "2026-09-24", "08:30", "09:30"),
      session("Practice 2", "2026-09-24", "12:00", "13:00"),
      session("Practice 3", "2026-09-25", "08:30", "09:30"),
      session("Qualifying", "2026-09-25", "12:00", "13:00"),
      session("Race", "2026-09-26", "11:00"),
    ],
    16: [
      session("Practice 1", "2026-10-09", "08:30", "09:30"),
      session("Sprint Qualifying", "2026-10-09", "12:30", "13:14"),
      session("Sprint", "2026-10-10", "09:00", "10:00"),
      session("Qualifying", "2026-10-10", "13:00", "14:00"),
      session("Race", "2026-10-11", "12:00"),
    ],
    17: [
      session("Practice 1", "2026-10-23", "17:30", "18:30"),
      session("Practice 2", "2026-10-23", "21:00", "22:00"),
      session("Practice 3", "2026-10-24", "17:30", "18:30"),
      session("Qualifying", "2026-10-24", "21:00", "22:00"),
      session("Race", "2026-10-25", "20:00"),
    ],
    18: [
      session("Practice 1", "2026-10-30", "18:30", "19:30"),
      session("Practice 2", "2026-10-30", "22:00", "23:00"),
      session("Practice 3", "2026-10-31", "17:30", "18:30"),
      session("Qualifying", "2026-10-31", "21:00", "22:00"),
      session("Race", "2026-11-01", "20:00"),
    ],
    19: [
      session("Practice 1", "2026-11-06", "15:30", "16:30"),
      session("Practice 2", "2026-11-06", "19:00", "20:00"),
      session("Practice 3", "2026-11-07", "14:30", "15:30"),
      session("Qualifying", "2026-11-07", "18:00", "19:00"),
      session("Race", "2026-11-08", "17:00"),
    ],
    20: [
      session("Practice 1", "2026-11-20", "00:30", "01:30"),
      session("Practice 2", "2026-11-20", "04:00", "05:00"),
      session("Practice 3", "2026-11-21", "00:30", "01:30"),
      session("Qualifying", "2026-11-21", "04:00", "05:00"),
      session("Race", "2026-11-22", "04:00"),
    ],
    21: [
      session("Practice 1", "2026-11-27", "13:30", "14:30"),
      session("Practice 2", "2026-11-27", "17:00", "18:00"),
      session("Practice 3", "2026-11-28", "14:30", "15:30"),
      session("Qualifying", "2026-11-28", "18:00", "19:00"),
      session("Race", "2026-11-29", "16:00"),
    ],
    22: [
      session("Practice 1", "2026-12-04", "09:30", "10:30"),
      session("Practice 2", "2026-12-04", "13:00", "14:00"),
      session("Practice 3", "2026-12-05", "10:30", "11:30"),
      session("Qualifying", "2026-12-05", "14:00", "15:00"),
      session("Race", "2026-12-06", "13:00"),
    ],
  };

  function session(name, date, start, end) {
    const key = name.toLowerCase().replace(/\s+/g, "-");
    return {
      key,
      name,
      date,
      startUtc: `${date}T${start}:00Z`,
      endUtc: end ? `${date}T${end}:00Z` : null,
      timeZone: "UTC",
      source: "https://www.formula1.com/en/racing/2026",
    };
  }

  if (!Array.isArray(window.F1_2026_CALENDAR)) return;
  window.F1_2026_CALENDAR = window.F1_2026_CALENDAR.map((event) => {
    if (event.type !== "race" || !sessionData[event.round]) return event;
    return {
      ...event,
      sessions: sessionData[event.round],
      sessionTimeZone: "UTC",
    };
  });
})();
