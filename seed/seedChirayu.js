const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Contest = require('../models/Contest');
const Report = require('../models/Report');
const Activity = require('../models/Activity');
const { calculateCombinedScore } = require('../utils/calculateRank');

dotenv.config();

async function seedChirayu() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mirai_codetrack');
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      StudentProfile.deleteMany({}),
      Contest.deleteMany({}),
      Report.deleteMany({}),
      Activity.deleteMany({})
    ]);
    console.log('Cleared all data');

    // Create Admin
    await User.create({
      name: 'Admin User',
      email: 'admin@mirai.edu',
      password: 'admin123',
      role: 'Admin',
      avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Admin'
    });

    // Create Chirayu Student
    const name = 'Chirayu Poddar';
    const email = 'chirayu.poddar@mirai.edu';
    const user = await User.create({
      name,
      email,
      password: 'student123',
      role: 'Student',
      avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`,
      isActive: true
    });

    const profile = await StudentProfile.create({
      user: user._id,
      usn: '1MI23CS001',
      branch: 'CSE',
      year: 3,
      leetcodeUsername: 'chirayu_poddar',
      codeforcesUsername: 'chirayu_poddar',
      skillTags: ['DP', 'Graphs', 'Binary Search'],
      goals: { weeklyProblems: 15, targetRating: 1800 }
    });

    profile.combinedScore = calculateCombinedScore(profile);
    await profile.save();

    console.log('Seed complete: Only Chirayu Poddar is in the database');
    console.log('Admin: admin@mirai.edu / admin123');
    console.log('Student: chirayu.poddar@mirai.edu / student123');
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding Chirayu:', error.message);
    process.exit(1);
  }
}

seedChirayu();
