export const spreads=[
  {id:'quiescent',title:'Quiescent',figure:'Inside Quiescent',note:'Save, organize and read.',screens:[
    ['/quiescent.png','Home','Save an article from Chrome to read later.'],
    ['/quiescent-library.png','Library','Saved articles grouped by reading status and folder.'],
    ['/quiescent-reader.png','Reader','An open article with highlights and a reading progress bar.']
  ],repo:'quiescent-app/quiescent',body:[
    'Where did I stop reading?',
    'I built Quiescent to save articles from Chrome. In my library, I can sort them by folder or see what I’m halfway through. The reader remembers my place and keeps my highlights and notes together.',
    'The extension and reader share a sign-in. I built the TypeScript API that stores reading progress in PostgreSQL and checks for reused refresh tokens.'
  ]},
  {id:'solar',title:'Solar flare\nmonitor',figure:'Reading the Sun',note:'Three regions in one forecast.',image:'/solar.png',body:[
    'Where might a flare begin?',
    'At the University Data Intelligence Lab, I built a system that forecasts solar flares over the next 24 hours. Every hour, two deep learning models examine the Sun’s magnetic field.',
    'I used three explainability techniques to locate candidate regions. The dashboard puts them over the original image so researchers can check the match.'
  ]},
  {id:'patient',title:'Patient\nManagement Service',figure:'Two paths through the system',note:'Only one path waits for a reply.',repo:'DucLe-2005/patient-management',body:[
    'Which calls can wait?',
    'I split the platform into seven Spring Boot services. When one needs an answer right away, it calls another over gRPC. Analytics can wait, so those events go through Kafka.',
    'Before a release to Amazon ECS, GitHub Actions runs 20 integration tests covering sign-in, patient workflows and communication between services.'
  ]},
  {id:'database',title:'Go Database',figure:'Following a B-tree',note:'Find 37 between 20 and 50.',repo:'DucLe-2005/go_database',body:[
    'What happens when a page changes?',
    'I wrote a small database in Go. Its B-tree keeps keys in order so a lookup can skip whole branches. In the sketch, two comparisons narrow the search to the middle page.',
    'For writes, I used copy-on-write and a double-write buffer to protect data during recovery. A free list tracks pages the engine can reuse.'
  ]},
  {id:'view',title:'Building the\nwriting room',figure:'The view from the desk',note:'Keep the mountains still.',body:[
    'How do you step inside a painting?',
    'I stretched the room over a grid of triangles. I pulled the desk closer and pushed the town farther away. From the doorway, the picture still lines up.',
    'Move to the side and the desk now slips past faster than the rooftops. That small difference in speed gives the room its depth.'
  ]},
  {id:'hinge',title:'A hinge made\nof paper',figure:'Anatomy of a letter',note:'The seal travels with the flap.',body:[
    'The tricky part was the wax seal.',
    'In the 3D study, I built the envelope from a back, three folded corners and a flap. A loose sheet of paper rests inside.',
    'The flap turns around its long edge. Attaching the seal to the flap lets them move together. I used the same idea for the piano lid, with the hinge behind the keys.'
  ]}
]
