# TasteMatch

Bao reads the food you already order and builds your food passport. Scan a table QR and the menu sorts itself for you and everyone at the table.

All restaurants, people, orders, ratings and reviews are sample data. Delivery-app imports are simulated.

## Try it

- Home and passport: `/`
- A table: `/t/demo` opens a new table with its own code, for example `/t/KMQX`. Share that link, or tap **Invite friends**.
- Restaurant screen: `/staff`

Demo login: any 10-digit Indian mobile, code **2894**.

## How it works

1. **Passport.** Log in, then pick Zomato, Swiggy or Gmail. Bao reads a simulated order history (the same mobile always gets the same history) and builds a taste DNA on 6 axes: spicy, sweet, savoury, tangy, smoky, creamy. No history? A 6-dish taste test does the same job. Diet, heat limit and allergies apply everywhere.
2. **Table.** Join with your passport. The table sees your name, taste and food rules, never your number or history. **Add demo friend** adds a sample passport so one phone can show a full table. Passports overlay into one taste graph.
3. **Table menu.**
   - **To share:** dishes everyone can eat, ranked half by the average match and half by the least-happy person, sized for the group (breads one each, others by how many a portion serves).
   - **For each of you:** best match, a **New for you** pick that people with a similar passport loved, and a drink.
   - **Surprise me** picks one of your top 5. The full menu is sorted by your match. Dishes your rules rule out are hidden, never just ranked low.
4. **Ask Bao.** Speak or type a wish ("creamy, not too spicy", "light veg under 300"). Bao shows the words it understood and picks a dish inside your rules. The table can take turns on one phone; the reveal gives one dish each. If the browser has no mic, Bao plays a sample request.
5. **Order.** One shared cart, live on every phone. **Send to kitchen** gives a numbered order. The restaurant screen marks it seen.
6. **Did it match?** Rate each dish after eating. Points: 50 for a passport, 20 per rating, 50 for a Brave Bite (eating your New-for-you pick). 300 points shows a sample free-dessert reward.
7. **Restaurant screen.** Live tables with a server brief (diets, heat, allergies), orders, who is eating today, most ordered, menu gaps (dishes hidden for half or more of diners) and ratings.

## Bao

Bao is an SVG character animated with Motion (`src/ui/Bao.tsx`): idle, listening, thinking, happy, hungry and eating, plus a tummy that fills through the visit. The component can be swapped for a Rive state machine without changing the screens.

## Run locally

```sh
npm install
npm run build
npm start          # http://localhost:8787
npm test
```

For UI work run `npm run server` and `npm run dev` together.

## Layout

- `shared/` menu, simulated imports, passport builder, matching, Ask Bao parser, protocol
- `server/` in-memory tables over WebSockets, static files
- `src/` passport flow, table screens, restaurant screen, Bao

Tables live in memory. A restart clears them.
