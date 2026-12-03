import React from 'react';
import styles from '@/styles/about.module.scss';

export default function About (): React.ReactElement
{
    return (
        <main id='about' className={styles.aboutPage}>
            <header className={styles.pageHeader}>
                <h1>About Us</h1>
                <p>Get to know our team and team members!</p>
            </header>

            <section id='sections' className={styles.sectionsNav}>
                <h2>Sections</h2>
                <ol>
                    <li><a href='#our-team'>About Our Team</a></li>
                    <li><a href='#team-members'>Team Members</a></li>
                    <li><a href='#sierra'>About Sierra</a></li>
                    <li><a href='#member-two'>About Kurt</a></li>
                    <li><a href='#member-three'>About Ammar</a></li>
                    <li><a href='#member-four'>About Freweini</a></li>
                    <li><a href='#member-five'>About Miguel</a></li>
                    <li><a href='#member-six'>About Nailah</a></li>
                </ol>
            </section>

            <section id='our-team' className={styles.ourTeam}>
                <h2>About Our Team</h2>
                <p>
                    Hi, welcome to our team members page for our project. Our team members include Sierra, Kurt, Ammar, Freweini, Miguel, and Nailah. In our computer science class, after our teacher assigned us a group of 5 classmates, we had to come up with an idea to do and make it by the end of our 14 week class. The idea that we came up was a trading card game, that has search engine application, that allows the user to search for cards across games like Magic the Gathering, Pokemon and Yu-Gi-Oh, that allows the person to view the details and prices, take quizzes, and or save their favorite cards. Our goal is to complete and make the website by end of our 14 week class.
                </p>
            </section>

            <section id='team-members' className={styles.teamMembers}>
                <h2>Team Members</h2>

                <div className={styles.memberList}>
                    <article id='sierra' className={`${styles.memberCard} ${styles.sierra}`}>
                        <h3>About Sierra</h3>
                        <p>
                            Hi, my name is Sierra. I work on the front end on the platform, mainly the html, and css part of it. My interests are playing pokemon go on my Iphone, tracing pokemon, playing with my dog and cat, and talking to my parents. I also like watching disney +, Netflix, peacock, and crunchrolly. I like to watch anime, cooking, kdrama tv shows, and also disney movies. My favorite characters are Simba from the Lion King, and Stitch from Lilo and Stitch. I started going into coding and doing it since I was in 5th grade. I continued and kept going until I picked my major as a computer science. After I transfer to the University of Delaware, then I am going to do a minor in artificial intelligence.
                        </p>
                    </article>

                    <article id='member-two' className={`${styles.memberCard} ${styles.memberTwo}`}>
                        <h3>About Kurt</h3>
                        <p>
                            Hi, this is Kurt, I worked on the backend architecture of the platform. I enjoy building platforms that are powered by React and have high user engagement. My tech stack usually consists of TypeScript and SASS where I also avoid using AppRouter and opt into using PagesRouter for simplicity while working on things like Next.js frameworks. The one thing that gave me a lot of trouble was making sure the state updates on the API responses are reflected on the frontend with proper hydration.
                        </p>
                    </article>

                    <article id='member-three' className={`${styles.memberCard} ${styles.memberThree}`}>
                        <h3>About Ammar</h3>
                        <p>
                            Hi, I&apos;m Ammar. I&apos;m a Computer Science student, and my main contributions to this project were helping brainstorm ideas, plan features, and come up with different functions that could be implemented into the program. I helped think through how users would interact with the platform and what features would make it more useful and enjoyable. I also contributed ideas for improving the search experience and organizing the different features of the application. I enjoyed collaborating with my teammates, sharing ideas, and helping turn our concepts into a working project. This experience has helped me improve my teamwork, problem-solving, and project-planning skills.
                        </p>
                    </article>

                    <article id='member-four' className={`${styles.memberCard} ${styles.memberFour}`}>
                        <h3>About Freweini</h3>
                        <p>
                            Hi, I&apos;m Freweini. I&apos;m pursuing an associate degree in Computer Science at Delaware Tech. My main role in this project was to design and style the overall appearance of the webpage. I focused on choosing colors, organizing the layout, and creating a clean, visually appealing, and user-friendly experience. Being part of this group and working with my teammates has helped me get to know them better. In addition, this project has helped me learn new things about web design, improve my design skills, and understand the importance of teamwork. The most important lesson I&apos;ve learned from this project is how creativity and collaboration can come together to build something meaningful. Outside of school, I enjoy going for walks at sunset because they help me refresh my mind and stay relaxed.
                        </p>
                    </article>

                    <article id='member-five' className={`${styles.memberCard} ${styles.memberFive}`}>
                        <h3>About Miguel</h3>
                        <p>
                            Hi, my name is Miguel. I am currently working on my bachelor&apos;s in Computer Science at DelTech and I plan to transfer over to UD. My role during this project has been making small tweaks and changes when needed. Typically, I add anything I think is needed to help improve the work. I&apos;ve learned throughout this project how to work with others and how to properly review the work to make any last-minute changes for the final product. Outside of school, I am someone who likes to be physically active and work on creative projects. When I&apos;m at home, I usually am on my computer making digital art or practicing front-end design, but when I&apos;m out of the house, I like to head to the gym or play pickleball/volleyball with my friends.
                        </p>
                    </article>

                    <article id='member-six' className={`${styles.memberCard} ${styles.memberSix}`}>
                        <h3>About Nailah</h3>
                        <p>
                            Hi my name is Nailah and I am a Computer Science major here at Delaware Tech. My main role in this project involved helping define the project scope, identifying which features would be feasible given our time and resources, and assisting with team coordination. This included considering the practicality of proposed features and helping establish realistic goals for our project. One of the most important skills I developed throughout this project was team collaboration. I learned the importance of maintaining communication with my teammates, asking questions when clarification was needed, and making sure that we were working toward a shared goal. Outside of class, I enjoy traveling, reading, and exercising.
                        </p>
                    </article>
                </div>
            </section>

            <footer className={styles.pageFooter}>
                <p>© 2026 Our Team. All Rights Reserved.</p>
            </footer>
        </main>
    );
}