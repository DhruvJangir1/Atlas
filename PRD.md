## Project Requirement Document ##
# Overrall Idea # 
- Main Concept: Let students be able to organize their assignments, homework, and tests within one place.
- When will they use it: Just as a brief look at their schedule and what they have coming up.
- They may update it for moments when a test or quiz gets shifted.
- Should be like a google calendar
- Should send notifications/reminders of things they have tomorrow or a specified date.
- Should be responsive on all devices.

# Audience #
- Busy students who are trying to manage their time without spending excessive time or effort into following a routine.
- Students who often forget when a test is coming up.
- Students who leave things for the night before a test or an assignment, and end up complaining that why they hadn't started earlier.

# Google Calender Look #
- The tool should have the same interface as google calendar, that is the navigation from week to week or month to month, background full calendar layout with the left columns having a mini calendar to quickly go to a specific date. Also a select object on the top right with day, week, month, year options and then the user should see only those on the calendar layout. So when the user clikcs the big arrow left or right he should go with the specified units like 1 year back or 1 week back or 1 day back, etc. Also, with these defined units the user should see the layouts with the defined units so like if he chose days, then in the layout, he should see only 1 day, and the arrows go 1 day back or forth and the same format should be applied for weeks, months, and years.  
- The ability to add evenets on any date should also be another feature that each date functions like a button where u can click it and it shows a modal, where you can enter the name, date, reminder stuff etc. 

## Reminders ##
- Student can have the dates/times set on google calendar, and they can set like a reminder thing where like let's say they got a test on Tuesday, then they can say like a reminder a day before at 11pm or a day before 7am or on the day at 5am, etc. 
- So when they try to create a new event, they obv get the modal where they can input color, subject, event title, and the reminder due dates. Regarding the reminder due dates, there should be this format: Reminder 1 : [Date with time] then at the exact same horizontal position with a decrease in vertical position, there should be a + sign, which can be used for creating another reminder component just below the prior one. The date should have that calendar input html component and the time should be like the time input component. With this approach, if a user wants a reminder in a bizarre order for the same event like Monday 6:03:11am, Tuesday 11:59:59pm, Thursday 3:00:01 am, then we would need to set a reminder for each of those times and create an independent REMINDERS row in ou DB for each of those days. In that case, we would use the REMINDERS table and identify each of those dates (TIMESTAMPTZ), titles, courses, etc.

- With this, they can get the reminders when they want it, no matter how many how whenever they want it.
- For this basic prototype, we will assume that the student is always in the same timezone.

- This is how we set up and define reminders.

# How do Reminders reach students #
- Take the user's email, and send an email saying the note that the student left on their reminder.
- Use Resend to send the emails. Get the API KEY and secure it in the .env file.
- Create a backend middleware async function called "sendStudentReminder" which reaches a backend REST API endpoint and will go there. This endpoint will be something like (not exactly) => /:studentId/:reminderId/CreateReminder 
- Make sure most of the endpoints have the authenticate middleware function for the ones where a student is doing an action on his behalf.

- To actually execute the function, we will use a supabase pg_cron and make a job.
 
## Data Storage ## 
- We will use POSTgreSQL with Supabase.
- We will make a DB schema for the account details, users, then the actual student infos.
- Tables include: USERS, EVENTS, REMINDERS.
- USERS columns: id, clerkId, email, createdAt(TIMESTAMPTZ),lastLoggedIn
- EVENTS columns: id, createdBy (will be the student id), subject, color, createdAt, eventTime (TIMESTAMPTZ), eventTitle.
- REMINDERS: id, eventId, createdBy (will be the student id), subject, createdAt, reminderDue (TIMESTAMPTZ), eventTitle.

- IMPORTANT CONNECTION -> REMINDERS will inherit eventId createdBy, subject, createdAt, eventTitle from EVENTS 

- Clerk will be used to let users log into their accounts, but Supabase will store the user data such as email, id, and the data mentioned above. Clerk will be the auth provider and supabase is the one storing the data in tables to look up the data without going to clerk each time (also makes accessing data more convinient as the things will have one place.)
- However, Supabase does not store the passwords.


- RLS policies will be used to ensure that we will only allow individual users to access their own data.
- For knowing how a user is using his own identification, we will track the user's clerkId and for the actions like creating, editing, or deleting reminders/events, we will make sure that the user will match that same clerkId.

- Potential downside: if that guy's clerkId is leaked, then others can send requests with this clerkId.
- How to handle this: make sure all the actions that require a user's clerkId are server side events.

## Constraints ##
- For the first version, just going to make calendar-like look, set reminders, add auth, and Supabase Integration.
