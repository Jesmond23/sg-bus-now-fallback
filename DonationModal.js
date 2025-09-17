import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native';
import Modal from 'react-native-modal';

import { useTheme } from './ThemeContext';

const heartIconDark = require('./assets/icons/hearts-modified.png');
const coffeeIconDark = require('./assets/icons/coffee-modified.png');
const supportIconDark = require('./assets/icons/support-modified.png');

const supportIcon = require('./assets/icons/support.png');
const heartIcon = require('./assets/icons/hearts.png');
const coffeeIcon = require('./assets/icons/coffee.png');

export default function DonationModal({visible, onClose}){
  const { darkMode } = useTheme();

  const backgroundColor = darkMode ? '#1a1a1a' : 'white';
  const textColor = darkMode ? '#eee' : '#222';
  const borderColor = darkMode ? '#444' : '#ddd';


const icons = {
  heart: darkMode ? heartIconDark : heartIcon,
  coffee: darkMode ? coffeeIconDark : coffeeIcon,
  support: darkMode ? supportIconDark : supportIcon,
};

  return(
    <Modal    isVisible={visible}
      onBackdropPress={onClose}
      onSwipeComplete={onClose}
      swipeDirection="down"
      animationIn="slideInUp"
      animationOut="slideOutDown"
      style={styles.modalContainer}>

  <View style={[styles.modal, { backgroundColor }]}>
    <Text style={[styles.title, { color: textColor }]}>Support the App ❤️</Text>

       <View style={styles.row}>
            <TouchableOpacity style={[styles.item, { borderColor }]} onPress={() => Alert.alert("Thank you!", "You tapped Say Thanks!")}>
            <Image source={icons.heart} style={styles.icon} />
                 <Text style={[styles.label, { color: textColor }]}>Say Thanks</Text>
              <Text style={styles.price}>$2.99</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.item, { borderColor }]} onPress={() => Alert.alert("Thank you!", "You tapped Buy a Coffee!")}>
               <Image source={icons.coffee} style={styles.icon} />
                <Text style={[styles.label, { color: textColor }]}>Buy a Coffee</Text>
              <Text style={styles.price}>$4.99</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity  style={[styles.item, { borderColor }]} onPress={() => Alert.alert("Thank you!", "You tapped Support App!")}>
                <Image source={icons.support} style={styles.icon} />
            <Text style={[styles.label, { color: textColor }]}>Support App</Text>
            <Text style={styles.price}>$7.99</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={{ fontSize: 16, color: '#007AFF' }}>Close</Text>
          </TouchableOpacity>
        </View>
        </Modal>
  )
}

const styles=StyleSheet.create({
modalContainer: {
  justifyContent: 'center',  // ⬅️ center vertically
  alignItems: 'center',      // ⬅️ center horizontally
  margin: 0,
},
  modal:{
    backgroundColor:'white',
    padding:20,
    borderRadius:10,
    width:'80%',
    alignItems:'center',

  },
  title:{
    fontSize:18,
    fontWeight:'600',
    marginBottom:20
  },
  row:{
    flexDirection:'row',
    gap:16,
    marginBottom:16
  },
  item:{
    alignItems:'center',
    padding:10,
    borderWidth:1,
    borderRadius:10,
    borderColor:'#ddd'
  },
  icon:{
    width:40,
    height:40,marginBottom:8
  },
  label:{
    fontSize:14,
    fontWeight:'500'
    },
      price: { 
        fontSize: 12, 
        color: 'gray',
         marginTop: 2 
         },
         closeBtn:{
           marginTop:20
         }
})