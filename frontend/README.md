#Edu Connect 🎓✨

For Students, By Students. A modern, all-in-one platform for collaborative learning, combining the best of community forums and real-time chat.

🚀 About The Project
Edu Connect is a web application designed to be the ultimate digital hub for university students. Traditional learning can be isolating, and finding the right people to study with can be a challenge. Edu Connect solves this by blending the community-driven, topic-based structure of Reddit with the real-time voice and text communication of Discord.

Students can create and join Communities for any subject, from "CS101 - Intro to Programming" to "History of Ancient Rome." Within these communities, they can create posts, share resources, ask questions, and, most importantly, spin up Study Rooms for live voice and text chat sessions.

Our goal is to create a focused, engaging, and powerful tool that makes collaborative learning seamless and effective.

Built With
This project is built with a modern, scalable tech stack, perfect for creating a dynamic user experience.

Frontend:

React.js

Tailwind CSS

Framer Motion for animations

React Router DOM for navigation

Backend & Database:

Firebase (for Authentication, Firestore Database, and more)

✨ Key Features
👥 Communities: Create or join public communities for any subject, course, or interest group. Each community has its own post feed.

✍️ Reddit-Style Posts & Threads: Users can create posts within communities, which can be upvoted, downvoted, and commented on, creating nested discussion threads.

🎙️ Study Rooms (Discord-Style): Any community member can launch a Study Room, complete with a dedicated voice channel and a persistent text chat for real-time collaboration.

🔒 Public & Private Rooms: Study Rooms can be made public for anyone in the community to join or private and accessible only via an invite link.

🎯 Personalized Feed: A smart home feed that aggregates posts from joined communities and tags a user follows, ensuring relevant content is always front and center.

👤 User Profiles & Customization: Users can set up their profile with a photo, bio, and select their favorite tags to personalize their experience from the very beginning.

⚙️ Getting Started
To get a local copy up and running, follow these simple steps.

Prerequisites
Make sure you have Node.js and npm installed on your machine.

**npm**

> npm install npm@latest -g

Installation
1. Clone the repo

> git clone [https://github.com/your-username/edu-connect.git](https://github.com/your-username/edu-connect.git)

2. Navigate to the project directory

> cd edu-connect

3. Install NPM packages

> npm install

### Set up your Firebase credentials

Create a project on Firebase.

Create a new file in the root of the project named .env

In your Firebase project settings, find your web app's configuration keys and add them to the .env file like this:

> REACT_APP_FIREBASE_API_KEY="your-api-key"
> REACT_APP_FIREBASE_AUTH_DOMAIN="your-auth-domain"
> REACT_APP_FIREBASE_PROJECT_ID="your-project-id"
> REACT_APP_FIREBASE_STORAGE_BUCKET="your-storage-bucket"
> REACT_APP_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
> REACT_APP_FIREBASE_APP_ID="your-app-id"

Start the development server

> npm start
