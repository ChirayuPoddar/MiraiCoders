const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Contest = require('../models/Contest');
const Report = require('../models/Report');
const Activity = require('../models/Activity');
const { calculateCombinedScore } = require('../utils/calculateRank');

dotenv.config();

const students = [
  ['Aarav Sharma', '1MI23CS001', 'CSE', 3, 'chirayu_poddar', 'chirayu_poddar', ['DP', 'Graphs', 'Binary Search', 'Trees']],
  ['Ananya Rao', '1MI23IS014', 'ISE', 2, 'ananyarao', 'ananya_r', ['Arrays', 'Greedy', 'Strings', 'Math']],
  ['Vivaan Mehta', '1MI22EC032', 'ECE', 4, 'vivaanm', 'vivaan_m', ['Graphs', 'DSU', 'Shortest Path', 'DP']],
  ['Diya Nair', '1MI24AI008', 'AIML', 1, 'diyanair', 'diya_n', ['Hashing', 'Two Pointers', 'Sorting', 'Greedy']],
  ['Ishaan Gupta', '1MI23CS019', 'CSE', 3, 'ishaangupta', 'ishaan_g', ['DP', 'Bitmasking', 'Recursion', 'Trees']],
  ['Meera Iyer', '1MI22IS006', 'ISE', 4, 'meeraiyer', 'meera_i', ['Graphs', 'DP', 'Heaps', 'Intervals']],
  ['Kabir Khan', '1MI24CS044', 'CSE', 1, 'kabirk', 'kabir_k', ['Arrays', 'Math', 'Greedy', 'Implementation']],
  ['Saanvi Patel', '1MI23AI026', 'AIML', 2, 'saanvip', 'saanvi_p', ['Strings', 'Trie', 'DP', 'Backtracking']],
  ['Arjun Reddy', '1MI22CS071', 'CSE', 4, 'arjunr', 'arjun_red', ['Graphs', 'Segment Tree', 'DP', 'Number Theory']],
  ['Riya Das', '1MI23EC018', 'ECE', 3, 'riyadas', 'riya_d', ['Arrays', 'Greedy', 'Sliding Window', 'Stacks']],
  ['Neel Joshi', '1MI24IS011', 'ISE', 1, 'neelcodes', 'neel_j', ['Sorting', 'Binary Search', 'Math', 'Graphs']],
  ['Tara Menon', '1MI22AI021', 'AIML', 4, 'taramenon', 'tara_m', ['DP', 'NLP', 'Graphs', 'Trees']],
  ['Yash Bhat', '1MI23CS058', 'CSE', 2, 'yashbhat', 'yash_b', ['Greedy', 'Graphs', 'DSU', 'Constructive']],
  ['Nisha Verma', '1MI24EC009', 'ECE', 1, 'nishav', 'nisha_v', ['Arrays', 'Strings', 'Math', 'Simulation']],
  ['Rohan Kulkarni', '1MI22IS040', 'ISE', 4, 'rohank', 'rohan_k', ['DP', 'Graphs', 'Flow', 'Geometry']]
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mirai_codetrack');
  await Promise.all([User.deleteMany({}), StudentProfile.deleteMany({}), Contest.deleteMany({}), Report.deleteMany({}), Activity.deleteMany({})]);

  await User.create([
    { name: 'Dr. Kavya Sen', email: 'admin@mirai.edu', password: 'admin123', role: 'Admin', avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Kavya%20Sen' },
    { name: 'Prof. Nikhil Rao', email: 'faculty@mirai.edu', password: 'admin123', role: 'Admin', avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Nikhil%20Rao' }
  ]);

  const profiles = [];
  for (let i = 0; i < students.length; i += 1) {
    const [name, usn, branch, year, lcHandle, cfHandle, skills] = students[i];
    const user = await User.create({
      name,
      email: `${name.toLowerCase().replaceAll(' ', '.')}@mirai.edu`,
      password: 'student123',
      role: 'Student',
      avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`,
      isActive: i !== 10 && i !== 14
    });
    const profile = await StudentProfile.create({
      user: user._id,
      usn,
      branch,
      year,
      leetcodeUsername: lcHandle,
      codeforcesUsername: cfHandle,
      skillTags: skills,
      goals: { weeklyProblems: 8 + (i % 8), targetRating: 1400 + i * 45 }
    });
    profile.combinedScore = calculateCombinedScore(profile);
    await profile.save();
    profiles.push(profile);
  }

  console.log('Seed complete');
  console.log('Admin: admin@mirai.edu / admin123');
  console.log('Student: aarav.sharma@mirai.edu / student123');
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
