# IntelliPlan: High-Fidelity Prototype

SFWRENG 4HC3, Group 32, Milestone 4. Plain HTML, CSS and JavaScript.

## Setup

Download or clone the repository and open `index.html` in a browser. There is nothing to install.

On a computer the app appears in a phone frame. On a phone it fills the screen.

## Trying the task flows

The panel beside the phone (a strip along the top on small screens) sets the phone's clock. These controls are not part of the app. Data resets when the page is reloaded or when you choose **Restart demo**.

| Moment | Task (HTA) | Steps |
| --- | --- | --- |
| Sun 9:30 pm | Plan the day (1) | Home > New Task. Add "Chart review" (Work, due Nov 30, 30 min). Add "Soccer pickup" (Home, Fixed commitment on, 6:00 pm). |
| Mon 9:30 am | Use a gap (3) | Open the notification. Choose **Add here** on the suggested task, or **Other tasks**. |
| Mon 12:00 pm | Adjust the plan (4) | **Report delay** on the notification, or **Ran long** on the appointment. Suggest changes, compare options, Accept. |
| Mon afternoon | Take a break (3.5) | **Add to schedule** on the notification. |
| Mon 10:00 pm | Wrap up the day (5) | **Let me decide**, check off finished tasks, move the rest, then **View Tuesday**. |

## Files

- `index.html`: page structure
- `css/style.css`: visual design
- `js/data.js`: sample data and app state
- `js/scheduler.js`: finding free time and suggesting changes
- `js/screens.js`: the app's screens
- `js/app.js`: navigation and interactions
