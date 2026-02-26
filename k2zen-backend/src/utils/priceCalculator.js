// Calculate estimated price for custom package
exports.calculateEstimatedPrice = (options) => {
  const {
    destination,
    activities,
    accommodation,
    transport,
    carType,
    duration,
    numberOfPeople
  } = options;

  let basePrice = 0;

  // Destination base price
  const destinationPrices = {
    skardu: 15000,
    hunza: 12000,
    naran: 8000,
    fairy_meadows: 20000,
    kashmir: 18000,
    other: 10000
  };
  basePrice += destinationPrices[destination] || 10000;

  // Activities
  const activityPrices = {
    hiking: 2000,
    camping: 3000,
    jeep_safari: 5000,
    river_rafting: 4000,
    snow_trekking: 6000,
    sightseeing: 1500,
    fishing: 2000,
    photography: 1000
  };
  
  if (activities && activities.length) {
    activities.forEach(activity => {
      basePrice += activityPrices[activity] || 0;
    });
  }

  // Accommodation
  const accommodationPrices = {
    standard_hotel: 3000,
    deluxe_hotel: 6000,
    luxury_resort: 12000,
    camping: 1500,
    budget_hotel: 2000
  };
  basePrice += accommodationPrices[accommodation] || 3000;

  // Transport
  if (transport === 'with_car') {
    const carPrices = {
      jeep: 5000,
      sedan: 3000,
      suv: 4000,
      minibus: 7000,
      coaster: 10000,
      luxury_suv: 8000
    };
    basePrice += carPrices[carType] || 4000;
  }

  // Multiply by duration and people
  const totalPrice = basePrice * (duration || 1) * (numberOfPeople || 1);

  return totalPrice;
};

// Calculate tax
exports.calculateTax = (amount, taxRate = 5) => {
  return (amount * taxRate) / 100;
};

// Calculate discount
exports.calculateDiscount = (amount, discountPercent) => {
  return (amount * discountPercent) / 100;
};

// Calculate final price
exports.calculateFinalPrice = (basePrice, taxRate = 5, discountPercent = 0) => {
  const discount = exports.calculateDiscount(basePrice, discountPercent);
  const afterDiscount = basePrice - discount;
  const tax = exports.calculateTax(afterDiscount, taxRate);
  return {
    basePrice,
    discount,
    afterDiscount,
    tax,
    finalPrice: afterDiscount + tax
  };
};