/////////////////////////////////////////////////////////////////////
// Copyright (c) Autodesk, Inc. All rights reserved
// Written by Autodesk Partner Development
//
// Permission to use, copy, modify, and distribute this software in
// object code form for any purpose and without fee is hereby granted,
// provided that the above copyright notice appears in all copies and
// that both that copyright notice and the limited warranty and
// restricted rights notice below appear in all supporting
// documentation.
//
// AUTODESK PROVIDES THIS PROGRAM "AS IS" AND WITH ALL FAULTS.
// AUTODESK SPECIFICALLY DISCLAIMS ANY IMPLIED WARRANTY OF
// MERCHANTABILITY OR FITNESS FOR A PARTICULAR USE.  AUTODESK, INC.
// DOES NOT WARRANT THAT THE OPERATION OF THE PROGRAM WILL BE
// UNINTERRUPTED OR ERROR FREE.
/////////////////////////////////////////////////////////////////////
'use strict';   

const express = require('express');
const { database }= require('../config');

const MongoClient = require('mongodb').MongoClient;
const router = express.Router();

// Sample price book database, you can create complex database per your request
const price_Book = [
    {
        "Type": "Concrete",
        "Price": 146,
        "Unit": "m3"
    }, {
        "Type": "Window",
        "Price": 1224,
        "Unit": "nr"
    }, {
        "Type": "Door",
        "Price": 1836,
        "Unit": "nr"
    }, {
        "Type": "Floor",
        "Price": 80,
        "Unit": "m2"
    }
]

const mongoClient = new MongoClient(database.url);

// connect to the database server, responding with an error if it fails
async function connect(res) {
    try {
        await mongoClient.connect();
        return true;
    } catch (err) {
        console.error(err);
        res.status(500).json({
            diagnostic: "failed to connect server"
        });
        return false;
    }
}


// reset the database
router.post('/pricebook/database', async (req, res, next) => {
    if (!await connect(res)) {
        return;
    }
    const dbo = mongoClient.db("Standard_Book");

    let collections;
    try {
        collections = await dbo.collections();
    } catch (err) {
        console.error(err);
        return (res.status(500).json({
            diagnostic: "failed to find existing collection"
        }));
    }
    const priceBook = collections.find( (item)=>{
        return item.collectionName == 'Price_Book';
    } )
    if( priceBook != null ){
        try {
            await dbo.collection("Price_Book").drop();
        } catch (err) {
            console.error(err);
            return (res.status(500).json({
                diagnostic: "failed to delete existing collection"
            }));
        }
    }
    try {
        const collection = await dbo.createCollection("Price_Book");
        let priceBookInfo = price_Book;
        const budgetCodeLength = req.body.budgetCodeLength;
        priceBookInfo.push({'budgetCodeLength': budgetCodeLength});
        await collection.insertMany(priceBookInfo);
        res.status(200).json(priceBookInfo);
    } catch (err) {
        console.error(err);
        return (res.status(500).json({
            diagnostic: "failed to create collection"
        }));
    }
})



/////////////////////////////////////////////////////////////////////
// get the price book info from database
/////////////////////////////////////////////////////////////////////
router.get('/pricebook/items', async (req, res, next) => {
    if (!await connect(res)) {
        return;
    }
    try {
        const collection = mongoClient.db("Standard_Book").collection("Price_Book");
        // perform actions on the collection object
        const docs = await collection.find({}).toArray();
        res.status(200).json(docs.filter(item => { return (item != null) }));
    } catch (err) {
        console.error(err);
        return (res.status(500).json({
            diagnostic: "failed to find the items in collection"
        }));
    }
});



/////////////////////////////////////////////////////////////////////
// Update the price book in database
/////////////////////////////////////////////////////////////////////
router.post('/pricebook/items', async (req, res, next) => {
    const requestBody = req.body;
    if (!await connect(res)) {
        return;
    }
    try {
        const collection = mongoClient.db("Standard_Book").collection("Price_Book");
        // perform actions on the collection object
        const result = await collection.updateOne({ "Type": requestBody.type }, { $set: { "Price": requestBody.unitPrice } });
        res.status(200).json(result);
    } catch (err) {
        console.error(err);
        return (res.status(500).json({
            diagnostic: "failed to update the items in collection"
        }));
    }
});



module.exports = router;
