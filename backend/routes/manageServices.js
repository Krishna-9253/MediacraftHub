const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const servicesDataPath = path.join(__dirname, '../servicesData.json');


// Fetch all services from JSON file
router.get('/admin/service-settings', async (req, res) => {
  try {
    const servicesData = JSON.parse(fs.readFileSync(servicesDataPath, 'utf-8'));
    res.json(servicesData.services);
  } catch (error) {
    console.error('Error fetching services:', error);
    res.status(500).json({ error: 'Server Error' });
  }
});

// Update service settings in JSON file
router.put('/admin/service-settings/:serviceType', async (req, res) => {
  const { serviceType } = req.params;
  const { settings } = req.body;

  try {
    let servicesData = JSON.parse(fs.readFileSync(servicesDataPath, 'utf-8'));

    // Find the service to update
    const serviceIndex = servicesData.services.findIndex(service => service.serviceType === serviceType);
    if (serviceIndex === -1) {
      return res.status(404).json({ error: 'Service not found' });
    }

    // Validate and update settings
    servicesData.services[serviceIndex].settings = settings;

    // Write updated data back to the JSON file
    fs.writeFileSync(servicesDataPath, JSON.stringify(servicesData, null, 2), 'utf-8');

    // Return updated service settings
    res.json(servicesData.services[serviceIndex]);
  } catch (error) {
    console.error(`Error updating ${serviceType} settings:`, error);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
